import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Camera, ImagePlus, MessageSquarePlus, StickyNote, ArrowDownRight, ArrowLeft, ArrowRight, Banknote, Building2, CalendarDays, Check, CheckCircle2, ChevronDown, CircleHelp, ClipboardCheck, Clock3, FileText, Home, House, MapPin, Pencil, Plus, Search, ShieldCheck, SlidersHorizontal, Trash2, Wallet, X } from 'lucide-react';
import { FloorPlan, HouseTile, Glyph } from './Art';
import { Words, useReveal } from './Motion';
import { deleteAllData, deleteProperty, getAnswers, getCosts, getEvidence, getNotes, getPhotos, getProperties, importBackupData, removeCost, removeNote, removePhoto, saveAnswer, saveCost, saveNote, savePhoto, saveProperty } from './db';
import { CHECKLIST, type CheckStatus, type EvidenceRecord, type InspectionAnswer, type InspectionNote, type InspectionPhoto, type PersonalisedCheck, type PropertyCost, type PropertyRecord } from './types';
import PersonalisedChecklistBuilder from './PersonalisedChecklistBuilder';
import './personalised-checklist.css';
import MarketingSite from './MarketingSite';
import AffordabilityCard from './AffordabilityCard';
import EvidenceRegister from './EvidenceRegister';
import { assessAffordability, moveInLines, parseMoveInQuery, rentMonthlyEquivalent, rentPeriodLabel, summarizeCosts, type MoveInInputs } from './finance';
import { isBackupFileSizeAllowed, MAX_BACKUP_BYTES, validateBackupPayload } from './backup';

type View = 'overview' | 'properties' | 'inspection' | 'costs' | 'compare' | 'settings';
const money = (amount: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(amount);
const shortDate = (value: string) => value ? new Date(value + 'T12:00:00').toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not scheduled';
const today = () => new Date().toISOString().slice(0, 10);
const newId = () => crypto.randomUUID();
const statusText: Record<CheckStatus, string> = { okay: 'Looks okay', concern: 'Needs attention', not_checked: 'Not checked', not_applicable: 'Not applicable' };
function blobToDataUrl(blob:Blob):Promise<string>{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)})}
function dataUrlToBlob(value:string):Blob{const parts=value.split(',');if(parts.length!==2||!/^data:[^;]+;base64$/.test(parts[0]))throw new Error('An attachment in this backup is invalid.');const mime=parts[0].slice(5).split(';')[0];const binary=atob(parts[1]);const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return new Blob([bytes],{type:mime})}

function WorkspaceApp() {
  const [view, setView] = useState<View>('overview');
  const [properties, setProperties] = useState<PropertyRecord[]>([]);
  useReveal(view + ':' + properties.length);
  const [activeId, setActiveId] = useState('');
  const [answers, setAnswers] = useState<InspectionAnswer[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [editingProperty, setEditingProperty] = useState<PropertyRecord | null>(null);
  const [rentDurationDraft, setRentDurationDraft] = useState<PropertyRecord['rentDuration']>('year');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [formError, setFormError] = useState('');
  const [prefill, setPrefill] = useState<MoveInInputs | null>(null);
  const toastTimer = useRef(0);
  function showToast(message: string, ms = 3200) {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(''), ms);
  }
  useEffect(() => () => window.clearTimeout(toastTimer.current), []);
  // With no property chosen in the URL, carry on with the one touched most recently.
  const mostRecent = useMemo(() => [...properties].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ?? null, [properties]);
  const active = (activeId ? properties.find(p => p.id === activeId) : mostRecent) ?? null;

  async function refresh() {
    try {
      const items = await getProperties();
      setProperties(items);
      if (activeId && !items.some(p => p.id === activeId)) setActiveId('');
    } catch {
      setError('Your local property records could not be opened. Try refreshing this page. If the problem continues, check browser storage settings.');
    } finally { setLoading(false); }
  }
  useEffect(() => { void refresh(); }, []);
  useEffect(() => {
    const readLocation = () => {
      const params = new URLSearchParams(window.location.search);
      const requestedView = params.get('view');
      const validViews: View[] = ['overview', 'properties', 'inspection', 'costs', 'compare', 'settings'];
      setView(requestedView && validViews.includes(requestedView as View) ? requestedView as View : 'overview');
      const requestedProperty = params.get('property');
      setActiveId(requestedProperty || '');
    };
    readLocation();
    const handlePopState = () => readLocation();
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('start') !== 'property') return;
    const estimate = parseMoveInQuery(url.searchParams);
    ['start', 'rent', 'period', 'months', 'agency', 'legal', 'caution', 'service'].forEach(key => url.searchParams.delete(key));
    window.history.replaceState(window.history.state, '', url);
    if (estimate) { setPrefill(estimate); setRentDurationDraft(estimate.rentDuration); }
    setShowCreate(true);
  }, []);
  useEffect(() => {
    if (!showCreate) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeCreate();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCreate]);
  const activeKey = active?.id ?? '';
  useEffect(() => {
    if (!activeKey) { setAnswers([]); return; }
    let cancelled = false;
    getAnswers(activeKey).then(a => { if (!cancelled) setAnswers(a); }).catch(() => setError('Could not load inspection details from this browser.'));
    return () => { cancelled = true; };
  }, [activeKey]);
  const allItems = [...CHECKLIST.flatMap(section => section.items), ...(active?.personalisedChecklist ?? [])];
  const answered = answers.filter(a => a.status !== 'not_checked').length;
  const concerns = answers.filter(a => a.status === 'concern').length;
  const progress = allItems.length ? Math.round((answered / allItems.length) * 100) : 0;
  const filtered = useMemo(() => properties.filter(p => (p.name + ' ' + p.address + ' ' + (p.listingSource ?? '') + ' ' + (p.contactName ?? '')).toLowerCase().includes(search.toLowerCase())), [properties, search]);

  async function createProperty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') || '').trim();
    const address = String(form.get('address') || '').trim();
    const listingSource = String(form.get('listingSource') || '').trim();
    const listingUrl = String(form.get('listingUrl') || '').trim();
    const contactName = String(form.get('contactName') || '').trim();
    const contactPhone = String(form.get('contactPhone') || '').trim();
    const decisionStatus = String(form.get('decisionStatus') || 'considering') as NonNullable<PropertyRecord['decisionStatus']>;
    const rentAmount = Number(form.get('rentAmount'));
    const bedrooms = Number(form.get('bedrooms'));
    const inspectionDate = String(form.get('inspectionDate') || '');
    const rentDuration = String(form.get('rentDuration') || 'year') as PropertyRecord['rentDuration'];
    const customMonths = Number(form.get('rentPeriodMonths'));
    if (!name || !address || !Number.isFinite(rentAmount) || rentAmount <= 0 || !Number.isInteger(bedrooms) || bedrooms < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(inspectionDate) || Number.isNaN(Date.parse(inspectionDate + 'T00:00:00')) || (rentDuration === 'custom' && (!Number.isInteger(customMonths) || customMonths < 1 || customMonths > 120))) { setFormError('Enter a property name, address, positive rent amount, valid bedroom count, viewing date, and a custom rental period between 1 and 120 months if selected.'); return; }
    const now = new Date().toISOString();
    if (listingUrl && !/^https?:\/\//i.test(listingUrl)) { setFormError('Enter a complete listing link beginning with https:// or http://.'); return; }
    const item: PropertyRecord = { ...(editingProperty ?? {} as PropertyRecord), id: editingProperty?.id ?? newId(), name, address, propertyType: String(form.get('propertyType') || 'Flat'), bedrooms, listingSource, listingUrl, contactName, contactPhone, decisionStatus, rentAmount, rentDuration, rentPeriodMonths: rentDuration === 'custom' ? customMonths : undefined, inspectionDate, createdAt: editingProperty?.createdAt ?? now, updatedAt: now, notes: String(form.get('notes') || '').trim() };
    const isNew = !editingProperty;
    const estimateCosts = isNew && prefill ? moveInLines({ ...prefill, rentAmount, rentDuration, rentPeriodMonths: rentDuration === 'custom' ? customMonths : undefined }) : [];
    try {
      await saveProperty(item);
      for (const line of estimateCosts) await saveCost({ id: newId(), propertyId: item.id, label: line.label, amount: line.amount, kind: line.kind, refundable: line.refundable, frequency: line.frequency, note: 'From your move-in estimate. Confirm with the agent.' });
      await refresh();
      setFormError('');
      setShowCreate(false);
      setEditingProperty(null);
      setPrefill(null);
      if (isNew) { setActiveId(item.id); navigate(estimateCosts.length ? 'costs' : 'inspection', item.id); }
      showToast(!isNew ? 'Property details updated. Your checklist, costs, notes and photos are unchanged.' : estimateCosts.length ? 'Property added with ' + estimateCosts.length + ' estimated costs. Confirm each one.' : 'Property added. Start with what you can observe.');
    } catch { setFormError('This property could not be saved. Your browser may be out of storage space.'); }
  }
  async function updateAnswer(itemId: string, status: CheckStatus) {
    if (!active) return;
    const answer: InspectionAnswer = { propertyId: active.id, itemId, status, note: answers.find(a => a.itemId === itemId)?.note ?? '', updatedAt: new Date().toISOString() };
    try { await saveAnswer(answer); setAnswers(previous => [...previous.filter(a => a.itemId !== itemId), answer]); }
    catch { setError('This checklist response could not be saved.'); }
  }
  async function savePersonalisedChecklist(propertyId: string, checks: PersonalisedCheck[]) {
    const current = properties.find(property => property.id === propertyId);
    if (!current) throw new Error('Choose a property before saving tailored checks.');
    const merged = new Map<string, PersonalisedCheck>((current.personalisedChecklist ?? []).map(check => [check.id, check] as const));
    checks.forEach(check => merged.set(check.id, check));
    const updated: PropertyRecord = { ...current, personalisedChecklist: [...merged.values()], updatedAt: new Date().toISOString() };
    try { await saveProperty(updated); setProperties(previous => previous.map(property => property.id === propertyId ? updated : property)); showToast('Your tailored checks have been added to this inspection.'); }
    catch { throw new Error('The tailored checklist could not be saved. Please try again.'); }
  }

  async function updateMonthlyBudget(monthlyBudget?: number) {
    if (!active) return;
    const updated: PropertyRecord = { ...active, monthlyBudget, updatedAt: new Date().toISOString() };
    try {
      await saveProperty(updated);
      setProperties(previous => previous.map(property => property.id === updated.id ? updated : property));
      showToast('Monthly housing budget saved.');
    } catch {
      throw new Error('The monthly housing budget could not be saved.');
    }
  }

  async function removeActive() {
    if (!active || !window.confirm('Delete this property and its inspection notes, costs, and checklist responses from this browser? This cannot be undone.')) return;
    try { await deleteProperty(active.id); setActiveId(''); await refresh(); navigate('properties', ''); showToast(active.name + ' was deleted.'); }
    catch { setError('The property could not be deleted.'); }
  }
  function navigate(next: View, propertyId = activeId) {
    setView(next);
    const url = new URL(window.location.href);
    url.searchParams.delete('start');
    url.searchParams.set('view', next);
    if (propertyId) url.searchParams.set('property', propertyId);
    else url.searchParams.delete('property');
    window.history.pushState({ goodGroundView: next, goodGroundProperty: propertyId || null }, '', url);
  }
  function goBack() {
    if (window.history.state?.goodGroundView) window.history.back();
    else navigate('overview');
  }
  function startInspection(property: PropertyRecord) {
    setActiveId(property.id);
    navigate('inspection', property.id);
  }
  function startCreate() { setEditingProperty(null); setPrefill(null); setFormError(''); setRentDurationDraft('year'); setShowCreate(true); }
  function startEdit(property: PropertyRecord) { setEditingProperty(property); setPrefill(null); setFormError(''); setRentDurationDraft(property.rentDuration); setShowCreate(true); }
  function closeCreate() { setShowCreate(false); setEditingProperty(null); setPrefill(null); setFormError(''); }
  async function updateStatus(property: PropertyRecord, decisionStatus: NonNullable<PropertyRecord['decisionStatus']>) {
    const updated: PropertyRecord = { ...property, decisionStatus, updatedAt: new Date().toISOString() };
    try { await saveProperty(updated); setProperties(previous => previous.map(p => p.id === updated.id ? updated : p)); showToast(property.name + ' marked as ' + decisionLabel[decisionStatus].toLowerCase() + '.'); }
    catch { setError('The status could not be saved.'); }
  }
  async function updateCheckNote(itemId: string, note: string) {
    if (!active) return;
    const current = answers.find(a => a.itemId === itemId);
    const answer: InspectionAnswer = { propertyId: active.id, itemId, status: current?.status ?? 'not_checked', note: note.trim().slice(0, 600), updatedAt: new Date().toISOString() };
    try { await saveAnswer(answer); setAnswers(previous => [...previous.filter(a => a.itemId !== itemId), answer]); }
    catch { setError('This note could not be saved.'); }
  }
  async function importData(file: File) {
    try {
      if (!isBackupFileSizeAllowed(file.size)) throw new Error('Backup file must be 50 MB or smaller.');
      const parsed = JSON.parse(await file.text()) as { schemaVersion: number; properties: PropertyRecord[]; details: Array<{ id: string; answers: InspectionAnswer[]; costs: PropertyCost[]; notes: InspectionNote[]; photos: Array<Omit<InspectionPhoto,'blob'> & {blob:string}>; evidence?: Array<Omit<EvidenceRecord,'blob'> & {blob?:string}> }> };
      const validationError = validateBackupPayload(parsed);
      if (validationError) throw new Error(validationError);
      if (!window.confirm('Import ' + parsed.properties.length + ' properties? This merges the backup into this browser. Matching IDs will be overwritten; unrelated records will remain. Photo evidence is included.')) return;
      const restoredDetails = parsed.details.map(detail => ({
        id: detail.id,
        answers: detail.answers,
        costs: detail.costs,
        notes: detail.notes,
        photos: detail.photos.map(photo => ({ ...photo, blob: dataUrlToBlob(photo.blob) })),
        evidence: (detail.evidence ?? []).map(item => ({ ...item, blob: item.blob ? dataUrlToBlob(item.blob) : undefined })),
      }));
      await importBackupData(parsed.properties, restoredDetails);
      await refresh();
      showToast('Backup imported. Review the merged records before relying on them.', 3800);
    } catch (e) {
      setError(e instanceof Error ? 'Import failed: ' + e.message : 'Import failed. Check that the file is a valid Good Ground JSON backup.');
    }
  }

  async function exportData() {
    try {
      const records = await getProperties();
      const details = await Promise.all(records.map(async property => ({
        id: property.id,
        answers: await getAnswers(property.id),
        costs: await getCosts(property.id),
        notes: await getNotes(property.id),
        photos: await Promise.all((await getPhotos(property.id)).map(async photo => ({...photo, blob: await blobToDataUrl(photo.blob)}))),
        evidence: await Promise.all((await getEvidence(property.id)).map(async item => ({...item, blob: item.blob ? await blobToDataUrl(item.blob) : undefined}))),
      })));
      const payload = { schemaVersion: 1, exportedAt: new Date().toISOString(), properties: records, details };
      const backupBlob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      if (backupBlob.size > MAX_BACKUP_BYTES) throw new Error('Backup exceeds the 50 MB import limit. Remove or reduce large photos, then export again.');
      const url = URL.createObjectURL(backupBlob);
      const a = document.createElement('a'); a.href = url; a.download = 'good-ground-backup.json'; a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Backup created. Keep it somewhere private and secure.', 3800);
    } catch (e) {
      setError(e instanceof Error ? 'Export failed: ' + e.message : 'Export failed. Your browser may not have enough memory to package the selected records and photos.');
    }
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="/" aria-label="Good Ground home"><span className="brand-mark"><Glyph size={20}/></span><span className="brand-copy">Good Ground</span></a>
      <div className="topbar-actions">
        {view !== 'overview' && <button className="workspace-back" onClick={goBack} aria-label="Go back to previous view"><ArrowLeft size={16}/><span>Back</span></button>}
        <button className="pill-cta" onClick={startCreate} aria-label="Add property"><Plus size={18}/><span className="pill-cta-label">Add property</span></button>
      </div>
    </header>
    <main className="page-content">
        {error && <div className="alert-error" role="alert"><CircleHelp size={17}/><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error"><X size={16}/></button></div>}
        {loading ? <div className="loading-state"><div className="loader"/><p>Opening your workspace…</p></div> : <div key={view} className="view-enter">
          {view === 'overview' && <Overview properties={properties} active={active} answered={answered} concerns={concerns} progress={progress} total={allItems.length} onCreate={startCreate} onNavigate={navigate} onOpen={startInspection}/>}
          {view === 'properties' && <PropertiesView properties={filtered} total={properties.length} search={search} setSearch={setSearch} onCreate={startCreate} onEdit={startEdit} onOpen={startInspection} onStatus={updateStatus} onDelete={async p => { if(window.confirm('Delete ' + p.name + ' and all its local inspection data?')) { try { await deleteProperty(p.id); await refresh(); } catch { setError('This property and its local records could not be deleted. Try again.'); } } }}/>}
          {view === 'inspection' && <InspectionView active={active} answers={answers} onCreate={startCreate} onEdit={startEdit} onAnswer={updateAnswer} onNote={updateCheckNote} onSaveChecklist={checks => active ? savePersonalisedChecklist(active.id, checks) : Promise.resolve()} onBack={() => navigate('properties')} onDelete={removeActive}/>}
          {view === 'costs' && <CostsView active={active} onCreate={startCreate} onSaveBudget={updateMonthlyBudget} onToast={showToast}/>}
          {view === 'compare' && <CompareView properties={properties} onOpen={startInspection} onCreate={startCreate}/>}
          {view === 'settings' && <SettingsView onExport={exportData} onImport={importData} onDeleteAll={async () => { if(!window.confirm('Permanently delete every property, checklist response, cost, note, and photo saved in this browser? Export a backup first if you may need these records. This cannot be undone.')) return; try { await deleteAllData(); setProperties([]); setActiveId(''); setAnswers([]); navigate('overview', ''); showToast('All local property data and photos have been deleted.'); } catch { setError('Could not delete all local data. Please try again.'); } }} count={properties.length}/>}
        </div>}
      </main>
      <footer className="page-footer"><span>Good Ground <span className="footer-dot">•</span> Make a better move.</span><span className="workspace-footer-links"><a href="/">Home</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><span>Decision support, not a property safety certification.</span></span></footer>
        {showCreate && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if(e.target === e.currentTarget) closeCreate(); }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="create-title"><div className="modal-head"><div><span className="eyebrow">{editingProperty ? 'Edit property' : 'New property'}</span><h2 id="create-title">{editingProperty ? 'Correct the property details.' : 'Let’s get the details down.'}</h2><p>{editingProperty ? 'Update the details without losing the inspection record.' : 'Add the basics now. You can fill in the rest while inspecting.'}</p></div><button className="icon-button" onClick={closeCreate} aria-label="Close"><X size={20}/></button></div><form onSubmit={createProperty} className="create-form">{formError&&<div className="alert-error" role="alert"><CircleHelp size={17}/><span>{formError}</span></div>}{prefill&&!editingProperty&&<div className="form-note estimate-note"><Wallet size={17}/><span>Your move-in estimate comes with you. After you save, the fees and deposit you entered are added to this property’s costs to confirm.</span></div>}<label>Property name <input name="name" defaultValue={editingProperty?.name ?? ''} placeholder="e.g. Flat on Awolowo Road" required autoFocus maxLength={90}/></label><label>Address or area <input name="address" defaultValue={editingProperty?.address ?? ''} placeholder="Street, neighbourhood, city" required maxLength={180}/></label><div className="form-row"><label>Property type<select name="propertyType" defaultValue={editingProperty?.propertyType ?? 'Flat'}><option>Flat</option><option>Self-contained</option><option>Duplex</option><option>Room</option><option>Terrace</option><option>Bungalow</option><option>Shared apartment</option><option>Other</option></select></label><label>Bedrooms<select name="bedrooms" defaultValue={String(editingProperty?.bedrooms ?? 1)}><option value="0">Studio / none</option><option value="1">1 bedroom</option><option value="2">2 bedrooms</option><option value="3">3 bedrooms</option><option value="4">4+ bedrooms</option></select></label></div><div className="form-row"><label>Listing source (optional)<input name="listingSource" defaultValue={editingProperty?.listingSource ?? ''} placeholder="e.g. Property website, agent, referral" maxLength={100}/></label><label>Decision status<select name="decisionStatus" defaultValue={editingProperty?.decisionStatus ?? 'considering'}><option value="considering">Considering</option><option value="viewed">Viewed</option><option value="shortlisted">Shortlisted</option><option value="ruled_out">Ruled out</option><option value="secured">Secured</option></select></label></div><label>Listing link (optional)<input name="listingUrl" type="url" defaultValue={editingProperty?.listingUrl ?? ''} placeholder="https://…" maxLength={500}/></label><div className="form-row"><label>Agent / contact name (optional)<input name="contactName" defaultValue={editingProperty?.contactName ?? ''} placeholder="Name of the person you spoke to" maxLength={100}/></label><label>Contact phone (optional)<input name="contactPhone" type="tel" defaultValue={editingProperty?.contactPhone ?? ''} placeholder="Phone number" maxLength={40}/></label></div><label>Advertised rent <div className="money-input"><span>₦</span><input name="rentAmount" type="number" min="1" step="1" defaultValue={editingProperty?.rentAmount ?? prefill?.rentAmount ?? ''} placeholder="e.g. 1800000" required/></div></label><div className="form-row"><label>Rent period<select name="rentDuration" value={rentDurationDraft} onChange={e=>setRentDurationDraft(e.target.value as PropertyRecord['rentDuration'])}><option value="month">Per month</option><option value="quarter">Every 3 months</option><option value="half_year">Every 6 months</option><option value="year">Per year</option><option value="custom">Custom period</option></select></label>{rentDurationDraft==='custom'&&<label>Custom rental period (months)<input name="rentPeriodMonths" type="number" min="1" max="120" step="1" defaultValue={editingProperty?.rentPeriodMonths ?? prefill?.rentPeriodMonths ?? 2} required/><small>Enter how many months each advertised rent payment covers.</small></label>}<label>Inspection date<input name="inspectionDate" type="date" defaultValue={editingProperty?.inspectionDate ?? today()} required/></label><label>General property notes (optional)<textarea name="notes" rows={3} defaultValue={editingProperty?.notes ?? ''} maxLength={2000} placeholder="Anything you want to remember about this property"/></label></div><div className="modal-actions"><button type="button" className="button-secondary" onClick={closeCreate}>Cancel</button><button type="submit" className="button-primary">{editingProperty ? 'Save changes' : 'Create property'} <ArrowRight size={16}/></button></div></form></section></div>}
    <Dock view={view} items={[
      { id: 'overview', label: 'Overview', icon: <Home size={20}/>, onClick: () => navigate('overview') },
      { id: 'properties', label: 'Places', icon: <Building2 size={20}/>, count: properties.length, onClick: () => navigate('properties') },
      { id: 'inspection', label: 'Inspect', icon: <ClipboardCheck size={20}/>, onClick: () => active ? navigate('inspection', active.id) : startCreate() },
      { id: 'costs', label: 'Costs', icon: <Wallet size={20}/>, onClick: () => active ? navigate('costs', active.id) : startCreate() },
      { id: 'compare', label: 'Compare', icon: <SlidersHorizontal size={20}/>, onClick: () => navigate('compare'), disabled: properties.length < 2 },
      { id: 'settings', label: 'Data', ariaLabel: 'Data and help', icon: <CircleHelp size={20}/>, onClick: () => navigate('settings') },
    ]}/>
    {toast && <div className="toast"><CheckCircle2 size={18}/>{toast}</div>}
  </div>;
}

type DockItem = { id: View; label: string; ariaLabel?: string; icon: ReactNode; count?: number; disabled?: boolean; onClick: () => void };

function Dock({ view, items }: { view: View; items: DockItem[] }) {
  const navRef = useRef<HTMLElement>(null);
  const [box, setBox] = useState<{ x: number; w: number } | null>(null);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const measure = () => {
      const el = navRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
      setBox(el ? { x: el.offsetLeft, w: el.offsetWidth } : null);
    };
    measure();
    const frame = window.requestAnimationFrame(() => setReady(true));
    window.addEventListener('resize', measure);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener('resize', measure); };
  }, [view]);
  return <div className="dock-wrap"><nav className="dock" ref={navRef} aria-label="Main navigation">
    <span className={'dock-indicator' + (ready && box ? ' ready' : '')} style={box ? { '--x': box.x + 'px', '--w': box.w + 'px' } as CSSProperties : undefined} aria-hidden="true"/>
    {items.map(item => <button key={item.id} className="dock-item" onClick={item.onClick} disabled={item.disabled} aria-current={view === item.id ? 'page' : undefined} aria-label={item.ariaLabel ?? (item.count ? item.label + ', ' + item.count : item.label)}>
      <span className="dock-icon">{item.icon}{item.count !== undefined && item.count > 0 && <span className="dock-count" aria-hidden="true">{item.count}</span>}</span>
      <span>{item.label}</span>
    </button>)}
  </nav></div>;
}

const decisionLabel = { considering:'Considering', viewed:'Viewed', shortlisted:'Shortlisted', ruled_out:'Ruled out', secured:'Secured' } as const;

const statusOrder = ['considering','viewed','shortlisted','secured','ruled_out'] as const;
type Decision = typeof statusOrder[number];

function PlaceCard({p,i,onOpen,onEdit,onDelete,onStatus}:{p:PropertyRecord;i:number;onOpen:(p:PropertyRecord)=>void;onEdit?:(p:PropertyRecord)=>void;onDelete?:(p:PropertyRecord)=>void;onStatus?:(p:PropertyRecord,s:Decision)=>void}) {
  const status = p.decisionStatus ?? 'considering';
  return <article className={'place-card tint-'+(i%4)+(status==='ruled_out'?' is-ruled-out':'')}>
    <div className="place-card-art"><span className="property-type-pill">{p.propertyType}</span><span className="property-card-number">{String(i+1).padStart(2,'0')}</span><HouseTile variant={i}/></div>
    <div className="place-card-body">
      <div className="property-card-title"><h3>{p.name}</h3>{(onEdit||onDelete)&&<div className="property-card-actions">{onEdit&&<button className="icon-button tiny" onClick={()=>onEdit(p)} aria-label={'Edit '+p.name} title="Edit property"><Pencil size={15}/></button>}{onDelete&&<button className="icon-button tiny danger" onClick={()=>onDelete(p)} aria-label={'Delete '+p.name}><Trash2 size={15}/></button>}</div>}</div>
      <p className="address-line"><MapPin size={15}/>{p.address}</p>
      <div className="property-card-meta"><span><Building2 size={15}/>{p.bedrooms===0?'Studio':p.bedrooms+' bed'}</span><span><CalendarDays size={15}/>{shortDate(p.inspectionDate)}</span></div>
      <div className="property-dossier-meta">{onStatus?<label className={'dossier-status dossier-select status-'+status}><span className="sr-only">Decision status for {p.name}</span><select value={status} onChange={e=>onStatus(p,e.target.value as Decision)}>{statusOrder.map(s=><option key={s} value={s}>{decisionLabel[s]}</option>)}</select><ChevronDown size={13} aria-hidden="true"/></label>:<span className={'dossier-status status-'+status}>{decisionLabel[status]}</span>}{p.listingSource&&<span>Source: {p.listingSource}</span>}{p.contactName&&<span>Contact: {p.contactName}</span>}</div>
      <div className="property-card-price"><div><strong>{money(p.rentAmount)}</strong><span>{rentPeriodLabel(p.rentDuration,p.rentPeriodMonths)}</span></div><button onClick={()=>onOpen(p)} aria-label={'Open '+p.name}><ArrowRight size={20}/></button></div>
    </div>
  </article>;
}

function PageHeading({ eyebrow, title, description, action }: {eyebrow:string;title:ReactNode;description:ReactNode;action?:ReactNode}) { return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>; }

function Overview({properties,active,answered,concerns,progress,total,onCreate,onNavigate,onOpen}:{properties:PropertyRecord[];active:PropertyRecord|null;answered:number;concerns:number;progress:number;total:number;onCreate:()=>void;onNavigate:(v:View,id?:string)=>void;onOpen:(p:PropertyRecord)=>void}) {
  const recent = [...properties].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,8);
  const pad = (n: number) => String(n).padStart(2,'0');
  const counts = statusOrder.map(s => [s, properties.filter(p => (p.decisionStatus ?? 'considering') === s).length] as const);
  const live = properties.filter(p => p.decisionStatus !== 'ruled_out');
  const cheapest = live.length ? live.reduce((a,b)=> rentMonthlyEquivalent(a.rentAmount,a.rentDuration,a.rentPeriodMonths) <= rentMonthlyEquivalent(b.rentAmount,b.rentDuration,b.rentPeriodMonths) ? a : b) : null;
  const nextStep = !active ? null : answered === 0 ? 'Start the walkthrough' : answered < total ? (total - answered) + ' checks still unknown' : concerns ? 'Review ' + concerns + (concerns===1?' concern':' concerns') : 'Every check answered';
  return <>
    <section className="ov-top">
      <div className="ov-top-copy">
        <span className="eyebrow"><span className="live-dot"/> Your workspace</span>
        <h1><Words text={properties.length ? 'Pick up where' : 'Your first place'} /> <em><Words text={properties.length ? 'you left off.' : 'starts here.'} start={3} /></em></h1>
        <div className="ov-actions">
          <button className="pill-button" onClick={onCreate}>Add a property <span className="pill-arrow"><ArrowRight size={16}/></span></button>
          {properties.length>0 ? <button className="button-secondary" onClick={() => onNavigate('properties')}>See all places</button> : <a className="button-secondary" href="/inspection-checklist">Preview the checklist</a>}
        </div>
      </div>
      <div className="ov-visual ov-visual-compact"><FloorPlan/></div>
    </section>

    {active && <section className="continue-card" aria-label={'Continue with ' + active.name}>
      <div className="continue-main">
        <span className="eyebrow">Most recent place</span>
        <h2>{active.name}</h2>
        <p><MapPin size={14}/> {active.address} <span className="inline-dot">·</span> {money(active.rentAmount)} {rentPeriodLabel(active.rentDuration,active.rentPeriodMonths)}</p>
        <div className="continue-actions">
          <button className="pill-button" onClick={() => onNavigate('inspection', active.id)}>{nextStep} <span className="pill-arrow"><ArrowRight size={16}/></span></button>
          <button className="button-secondary" onClick={() => onNavigate('costs', active.id)}><Wallet size={15}/> Costs</button>
        </div>
      </div>
      <div className="continue-ring"><div className="ring" style={{'--p':progress} as CSSProperties} role="img" aria-label={progress+' percent of checks answered'}><span>{progress}%</span></div><small>{answered} of {total} checks</small></div>
      <div className="continue-stats">
        <div className="tile tile-peach"><strong>{pad(concerns)}</strong><span>concerns flagged</span></div>
        <div className="tile tile-sky"><strong>{pad(total - answered)}</strong><span>still unknown</span></div>
      </div>
    </section>}

    {properties.length>0 && <section className="ov-pipeline" aria-label="Where your places stand">
      {counts.map(([s,n])=><button key={s} className={'pipe pipe-'+s} onClick={()=>onNavigate('properties')}><strong>{pad(n)}</strong><span>{decisionLabel[s]}</span></button>)}
      {cheapest && <div className="pipe pipe-note"><span>Lowest monthly rent so far</span><b>{cheapest.name}</b><small>{money(rentMonthlyEquivalent(cheapest.rentAmount,cheapest.rentDuration,cheapest.rentPeriodMonths))} a month, rent only</small></div>}
    </section>}

    <section className="shortlist">
      <div className="shortlist-head"><div><span className="eyebrow">Your shortlist</span><h2>{properties.length ? <>Places in the <em>mix.</em></> : <>Nothing saved <em>yet.</em></>}</h2></div>{properties.length>0&&<button className="text-link" onClick={() => onNavigate('properties')}>All places <ArrowRight size={16}/></button>}</div>
      {properties.length ? <div className="shortlist-rail">{recent.map((p,i)=><PlaceCard key={p.id} p={p} i={i} onOpen={onOpen}/>)}</div> : <div className="empty-shortlist"><HouseTile variant={0}/><h3>Add the place you’re viewing next.</h3><p>Put in what you know now. Fill in the rest during the viewing.</p><button className="pill-button" onClick={onCreate}>Add your first property <span className="pill-arrow"><ArrowRight size={16}/></span></button></div>}
    </section>

    <section className="ov-section">
      <div className="ov-section-head"><div><span className="eyebrow">How it works</span><h2>From viewing <em>to decision.</em></h2></div></div>
      <ol className="step-list">{[
        { n:'01', title:'Add a place', stat: properties.length ? pad(properties.length) + (properties.length===1?' saved':' saved') : 'None yet', go: onCreate },
        { n:'02', title:'Look closely', stat: active ? answered + ' / ' + total + ' checks' : 'Add a place first', go: () => active ? onNavigate('inspection', active.id) : onCreate() },
        { n:'03', title:'Count the cost', stat: active ? 'Open the breakdown' : 'Add a place first', go: () => active ? onNavigate('costs', active.id) : onCreate() },
        { n:'04', title:'Compare calmly', stat: properties.length >= 2 ? properties.length + ' ready' : 'Needs two places', go: () => properties.length >= 2 ? onNavigate('compare') : onCreate() },
      ].map(step=><li key={step.n}><button className="step-row" onClick={step.go}><span className="step-index">{step.n}</span><h3>{step.title}</h3><span className="step-stat">{step.stat}</span><ArrowRight className="step-arrow" size={18} aria-hidden="true"/></button></li>)}</ol>
    </section>

    <div className="bottom-note"><div className="note-icon"><ShieldCheck size={20}/></div><p><b>Decision support, not certification.</b> Good Ground organises what you observed. It cannot verify a landlord or guarantee a building is safe.</p><button onClick={() => onNavigate('settings')}>How your data works <ArrowRight size={15}/></button></div>
  </>;
}

type SortKey = 'recent' | 'rent' | 'viewing' | 'name';
function PropertiesView({properties,total,search,setSearch,onCreate,onEdit,onOpen,onDelete,onStatus}:{properties:PropertyRecord[];total:number;search:string;setSearch:(s:string)=>void;onCreate:()=>void;onEdit:(p:PropertyRecord)=>void;onOpen:(p:PropertyRecord)=>void;onDelete:(p:PropertyRecord)=>void;onStatus:(p:PropertyRecord,s:Decision)=>void}) {
 const [filter,setFilter]=useState<Decision|'all'>('all');
 const [sort,setSort]=useState<SortKey>('recent');
 const shown = useMemo(()=>{
   const list = properties.filter(p=>filter==='all'||(p.decisionStatus??'considering')===filter);
   const monthly=(p:PropertyRecord)=>rentMonthlyEquivalent(p.rentAmount,p.rentDuration,p.rentPeriodMonths);
   return [...list].sort((a,b)=> sort==='rent' ? monthly(a)-monthly(b) : sort==='viewing' ? (a.inspectionDate||'').localeCompare(b.inspectionDate||'') : sort==='name' ? a.name.localeCompare(b.name) : b.updatedAt.localeCompare(a.updatedAt));
 },[properties,filter,sort]);
 const countFor=(s:Decision)=>properties.filter(p=>(p.decisionStatus??'considering')===s).length;
 return <><PageHeading eyebrow="Your shortlist" title={<>Places on your <em>shortlist.</em></>} description="Every viewing, fee and follow-up, tied to the right place."/>
 <div className="toolbar"><div className="search-field"><Search size={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name, area, source or contact" aria-label="Search properties"/>{search&&<button className="search-clear" onClick={()=>setSearch('')} aria-label="Clear search"><X size={16}/></button>}</div>
 <label className="sort-field"><span>Sort</span><select value={sort} onChange={e=>setSort(e.target.value as SortKey)}><option value="recent">Recently updated</option><option value="rent">Lowest monthly rent</option><option value="viewing">Viewing date</option><option value="name">Name</option></select></label></div>
 {total>0&&<div className="filter-chips" role="group" aria-label="Filter by decision status"><button className={'chip-filter'+(filter==='all'?' on':'')} aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>All <b>{properties.length}</b></button>{statusOrder.map(s=><button key={s} className={'chip-filter chip-'+s+(filter===s?' on':'')} aria-pressed={filter===s} onClick={()=>setFilter(s)} disabled={!countFor(s)&&filter!==s}>{decisionLabel[s]} <b>{countFor(s)}</b></button>)}</div>}
 {shown.length ? <div className="property-grid">{shown.map((p,i)=><PlaceCard key={p.id} p={p} i={i} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete} onStatus={onStatus}/>)}</div>:<div className="empty-state"><div className="empty-illustration"><House size={32}/></div><h3>{total===0?'Your shortlist is empty':'Nothing matches'}</h3><p>{total===0?'Add the first property you want to inspect. You can track costs, checks and questions for each one.':'Try another search, or clear the status filter.'}</p>{total===0?<button className="button-primary" onClick={onCreate}><Plus size={18}/> Add property</button>:<button className="button-secondary" onClick={()=>{setSearch('');setFilter('all')}}>Clear search and filter</button>}</div>}</>;
}

function InspectionView({active,answers,onCreate,onEdit,onAnswer,onNote,onSaveChecklist,onBack,onDelete}:{active:PropertyRecord|null;answers:InspectionAnswer[];onCreate:()=>void;onEdit:(p:PropertyRecord)=>void;onAnswer:(id:string,s:CheckStatus)=>void;onNote:(id:string,note:string)=>Promise<void>;onSaveChecklist:(checks:PersonalisedCheck[])=>Promise<void>;onBack:()=>void;onDelete:()=>void}) {
 const [expanded,setExpanded] = useState<string[]>([CHECKLIST[0].section]);
 const [notesRefreshKey,setNotesRefreshKey] = useState(0);
 const [followUpNotice,setFollowUpNotice] = useState('');
 const [followUpError,setFollowUpError] = useState('');
 if (!active) return <div className="empty-state"><div className="empty-illustration"><ClipboardCheck size={30}/></div><h3>Choose a property to inspect</h3><p>Each checklist response is saved against a specific property.</p><button className="button-primary" onClick={onCreate}><Plus size={17}/> Add property</button><button className="text-link" onClick={onBack}>View your properties</button></div>;
 const propertyId = active.id;
 const allChecks = [...CHECKLIST.flatMap(section=>section.items), ...(active.personalisedChecklist ?? [])];
 const answered = answers.filter(a=>a.status!=='not_checked').length;
 const concerns = answers.filter(a=>a.status==='concern').length;
 const answerFor = (id:string) => answers.find(a=>a.itemId===id);
 async function addFollowUpQuestion(question:string) { const note:InspectionNote={id:newId(),propertyId,question,answer:'',resolved:false,createdAt:new Date().toISOString()}; setFollowUpError(''); try { const existing = await getNotes(propertyId); if (existing.some(n=>n.question.trim().toLowerCase()===question.trim().toLowerCase())) { setFollowUpNotice('That question is already on your follow-up list.'); window.setTimeout(()=>setFollowUpNotice(''),3000); return; } await saveNote(note); setNotesRefreshKey(value=>value+1); setFollowUpNotice('Question added to your follow-up list.'); window.setTimeout(()=>setFollowUpNotice(''),3000); } catch { setFollowUpError('This question could not be added to your follow-up list.'); } }
 return <><button className="back-link" onClick={onBack}><ArrowLeft size={15}/> All properties</button><PageHeading eyebrow="Property inspection" title={active.name} description={<><MapPin size={14}/> {active.address} <span className="inline-dot">·</span> Viewing date {shortDate(active.inspectionDate)}{active.decisionStatus&&<><span className="inline-dot">·</span>{({considering:'Considering',viewed:'Viewed',shortlisted:'Shortlisted',ruled_out:'Ruled out',secured:'Secured'} as const)[active.decisionStatus]}</>}</>} action={<div className="inspection-actions"><button className="button-secondary" onClick={()=>onEdit(active)}><FileText size={15}/> Edit details</button><button className="button-secondary" onClick={()=>window.print()}><FileText size={15}/> Print report</button><button className="button-secondary" onClick={onDelete}><Trash2 size={15}/> Delete</button></div>}/><div className="summary-blocks"><div className="summary-block tone-sky"><span className="eyebrow">Checklist progress</span><strong>{answered}<small> / {allChecks.length}</small></strong><div className="progress-track"><span style={{width:(allChecks.length ? answered/allChecks.length*100 : 0)+'%'}}/></div><p>{answered===0?'Start with the first section.':answered+' checks answered so far.'}</p></div><div className="summary-block tone-peach"><span className="eyebrow">Items to follow up</span><strong className="concern-number">{String(concerns).padStart(2,'0')}</strong><p>Concerns you marked for a closer look.</p></div><div className="summary-block tone-butter"><span className="eyebrow">Rent as advertised</span><strong className="rent-amount">{money(active.rentAmount)}</strong><p>{rentPeriodLabel(active.rentDuration,active.rentPeriodMonths)}. Other charges may apply.</p></div></div><div className="section-head checklist-section-head"><div><span className="eyebrow">Guided walkthrough</span><h2>Look closely. Record honestly.</h2><p>Choose the response that reflects what you actually checked.</p></div><span className="checklist-count">{answered} / {allChecks.length} completed</span></div>{followUpNotice&&<p className="tailored-feedback" role="status">{followUpNotice}</p>}{followUpError&&<div className="alert-error" role="alert">{followUpError}</div>}<PersonalisedChecklistBuilder property={active} checks={active.personalisedChecklist ?? []} answers={answers} onSave={onSaveChecklist} onAnswer={onAnswer} onAddQuestion={addFollowUpQuestion}/><div className="checklist-sections">{CHECKLIST.map((section,idx)=>{const done=section.items.filter(item=>answerFor(item.id)&&answerFor(item.id)?.status!=='not_checked').length;const isOpen=expanded.includes(section.section);return <section className="checklist-section" key={section.section}><button className="checklist-section-title" onClick={()=>setExpanded(old=>isOpen?old.filter(s=>s!==section.section):[...old,section.section])}><span className="section-number">{String(idx+1).padStart(2,'0')}</span><span className="section-title-copy"><b>{section.section}</b><small>{done} of {section.items.length} answered</small></span><span className="section-mini-progress"><i style={{width:(done/section.items.length*100)+'%'}}/></span><ChevronDown size={18} className={isOpen?'chevron-open':''}/></button>{isOpen&&<div className="checklist-items">{section.items.map(item=>{const response=answerFor(item.id)?.status??'not_checked';return <div className={'check-item check-'+response} key={item.id}><div className="check-item-copy"><b>{item.label}</b><p>{item.help}</p><CheckExtras note={answerFor(item.id)?.note ?? ''} concern={response==='concern'} onNote={note=>onNote(item.id,note)} onFollowUp={()=>addFollowUpQuestion(item.label+': what will be done about this, and by when?')}/></div><div className="status-options">{(['okay','concern','not_checked','not_applicable'] as CheckStatus[]).map(status=><button key={status} className={'status-option status-'+status+(response===status?' status-selected':'')} onClick={()=>onAnswer(item.id,status)} aria-pressed={response===status} title={statusText[status]}>{status==='okay'?<Check size={14}/>:status==='concern'?<CircleHelp size={14}/>:status==='not_checked'?<Clock3 size={14}/>:<span className="na-mark">—</span>}<span>{status==='okay'?'Okay':status==='concern'?'Concern':status==='not_checked'?'Not checked':'N/A'}</span></button>)}</div></div>})}</div>}</section>})}</div><PrintReport active={active} answers={answers}/><NotesPanel propertyId={active.id} refreshKey={notesRefreshKey}/><PhotosPanel propertyId={active.id}/><EvidenceRegister propertyId={active.id}/><div className="bottom-note"><div className="note-icon"><ShieldCheck size={19}/></div><p><b>Keep the standard honest.</b> “Okay” means you observed no obvious issue during this viewing. It does not certify the condition of the property. If you could not check it, leave it as not checked.</p></div></>;
}

function CheckExtras({note,concern,onNote,onFollowUp}:{note:string;concern:boolean;onNote:(note:string)=>Promise<void>;onFollowUp:()=>void}) {
 const [open,setOpen]=useState(false);
 const [draft,setDraft]=useState(note);
 const [saving,setSaving]=useState(false);
 useEffect(()=>{setDraft(note)},[note]);
 async function save(){setSaving(true);try{await onNote(draft);setOpen(false)}finally{setSaving(false)}}
 return <div className="check-extras">
  {note&&!open&&<p className="check-note"><StickyNote size={13}/> {note}</p>}
  <div className="check-extra-actions">
   <button type="button" className="mini-link" onClick={()=>setOpen(v=>!v)} aria-expanded={open}><StickyNote size={13}/> {note?'Edit note':'Add a note'}</button>
   {concern&&<button type="button" className="mini-link mini-concern" onClick={onFollowUp}><MessageSquarePlus size={13}/> Add to follow-ups</button>}
  </div>
  {open&&<div className="check-note-editor"><textarea rows={2} value={draft} maxLength={600} onChange={e=>setDraft(e.target.value)} placeholder="What did you see or hear?" aria-label="Note for this check" autoFocus/><div><button type="button" className="button-secondary" onClick={()=>{setDraft(note);setOpen(false)}}>Cancel</button><button type="button" className="button-primary" disabled={saving} onClick={save}>{saving?'Saving…':'Save note'}</button></div></div>}
 </div>;
}

function NotesPanel({propertyId,refreshKey=0}:{propertyId:string;refreshKey?:number}) {
 const [notes,setNotes]=useState<import('./types').InspectionNote[]>([]);
 const [draft,setDraft]=useState('');
 const [answerDraft,setAnswerDraft]=useState('');
 const [error,setError]=useState('');
 useEffect(()=>{let cancelled=false;getNotes(propertyId).then(items=>{if(!cancelled)setNotes(items)}).catch(()=>setError('Could not load your follow-up questions.'));return()=>{cancelled=true}},[propertyId,refreshKey]);
 async function add(event:FormEvent<HTMLFormElement>){event.preventDefault();const question=draft.trim();if(!question)return;const note:import('./types').InspectionNote={id:newId(),propertyId,question,answer:answerDraft.trim(),resolved:false,createdAt:new Date().toISOString()};try{await saveNote(note);setNotes(old=>[note,...old]);setDraft('');setAnswerDraft('')}catch{setError('This question could not be saved.')}}
 async function remove(id:string){try{await removeNote(id);setNotes(old=>old.filter(n=>n.id!==id))}catch{setError('This question could not be removed.')}}
 async function resolve(note:import('./types').InspectionNote){const updated={...note,resolved:!note.resolved};try{await saveNote(updated);setNotes(old=>old.map(n=>n.id===note.id?updated:n))}catch{setError('This update could not be saved.')}}
 return <section className="panel notes-panel"><div className="panel-head"><div><span className="eyebrow">Follow-up log</span><h2>Questions to get answered</h2></div><span className="round-icon"><CircleHelp size={19}/></span></div><p className="panel-intro">Write down anything the agent or landlord needs to clarify. Keep the answer with the question.</p>{error&&<div className="alert-error" role="alert">{error}<button onClick={()=>setError('')}><X size={14}/></button></div>}<form className="note-entry-form" onSubmit={add}><label>Question or issue<input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="e.g. Who pays for repairs to the water pump?" required maxLength={220}/></label><label>Answer or agreement, if known<input value={answerDraft} onChange={e=>setAnswerDraft(e.target.value)} placeholder="Leave blank until confirmed" maxLength={500}/></label><button type="submit" className="button-primary"><Plus size={15}/> Add to follow-up log</button></form>{notes.length>0&&<div className="notes-list">{notes.map(note=><article className={'follow-up-item '+(note.resolved?'follow-up-resolved':'')} key={note.id}><button className={'resolve-check '+(note.resolved?'resolve-checked':'')} onClick={()=>resolve(note)} aria-label={note.resolved?'Mark unresolved':'Mark answered'}>{note.resolved&&<Check size={13}/>}</button><div className="follow-up-copy"><b>{note.question}</b>{note.answer?<p>{note.answer}</p>:<small>Answer still needed</small>}<span>{note.resolved?'MARKED AS ANSWERED':'ADDED '+shortDate(note.createdAt.slice(0,10)).toUpperCase()}</span></div><button className="icon-button tiny danger" onClick={()=>remove(note.id)} aria-label="Delete question"><Trash2 size={14}/></button></article>)}</div>}</section>;
}
function PhotoThumb({photo,onRemove,onToggleInclude}:{photo:InspectionPhoto;onRemove:(id:string)=>void;onToggleInclude:(photo:InspectionPhoto)=>void}) {
 const [url,setUrl]=useState('');
 useEffect(()=>{const next=URL.createObjectURL(photo.blob);setUrl(next);return()=>URL.revokeObjectURL(next)},[photo.blob]);
 return <article className="evidence-card"><div className="evidence-image">{url&&<img src={url} alt={photo.caption||photo.name}/>}<span className="evidence-date">{shortDate(photo.createdAt.slice(0,10))}</span></div><div className="evidence-caption"><b>{photo.caption||photo.name}</b><small>{photo.name}</small><button className="icon-button tiny danger" onClick={()=>onRemove(photo.id)} aria-label="Remove photo"><Trash2 size={14}/></button></div><label className="evidence-report-toggle"><input type="checkbox" checked={photo.includeInReport!==false} onChange={()=>onToggleInclude(photo)}/> Include in printable report</label></article>;
}
function PhotosPanel({propertyId}:{propertyId:string}) {
 const [photos,setPhotos]=useState<InspectionPhoto[]>([]);
 const [caption,setCaption]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 useEffect(()=>{let cancelled=false;getPhotos(propertyId).then(items=>{if(!cancelled)setPhotos(items)}).catch(()=>setError('Could not load saved photos.'));return()=>{cancelled=true}},[propertyId]);
 async function addFiles(event:ChangeEvent<HTMLInputElement>){const files=Array.from(event.currentTarget.files??[]);event.currentTarget.value='';if(!files.length)return;const invalid=files.find(file=>!file.type.startsWith('image/')||file.size>8*1024*1024);if(invalid){setError('Choose image files under 8 MB each. Large images can fill browser storage quickly.');return}setBusy(true);setError('');try{const added:InspectionPhoto[]=[];for(const file of files){const photo:InspectionPhoto={id:newId(),propertyId,name:file.name,mimeType:file.type,blob:file,caption:caption.trim(),createdAt:new Date().toISOString(),includeInReport:true};await savePhoto(photo);added.push(photo)}setPhotos(old=>[...added,...old]);setCaption('')}catch{setError('The image could not be saved. Browser storage may be full.')}finally{setBusy(false)}}
 async function remove(id:string){try{await removePhoto(id);setPhotos(old=>old.filter(photo=>photo.id!==id))}catch{setError('The image could not be removed.')}}
 async function toggleReport(photo:InspectionPhoto){const updated={...photo,includeInReport:photo.includeInReport===false};try{await savePhoto(updated);setPhotos(old=>old.map(item=>item.id===photo.id?updated:item))}catch{setError('The report selection could not be saved.')}}
 return <section className="panel photos-panel"><div className="panel-head"><div><span className="eyebrow">Visual evidence</span><h2>Photos from the viewing</h2></div><span className="round-icon"><Camera size={19}/></span></div><p className="panel-intro">Photograph visible issues, meters, fittings, damage, and anything you want to ask about. Get permission before photographing people or private belongings.</p>{error&&<div className="alert-error" role="alert">{error}<button onClick={()=>setError('')}><X size={14}/></button></div>}<div className="photo-upload-row"><label className="photo-caption-field">Caption (optional)<input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="e.g. Damp patch beside bedroom window" maxLength={140}/></label><label className={'button-secondary photo-upload photo-camera '+(busy?'upload-disabled':'')}>{busy?'Saving…':<><Camera size={16}/> Take a photo</>}<input type="file" accept="image/*" capture="environment" disabled={busy} onChange={addFiles}/></label><label className={'button-primary photo-upload '+(busy?'upload-disabled':'')}>{busy?'Saving…':<><ImagePlus size={16}/> Add photos</>}<input type="file" accept="image/*" multiple disabled={busy} onChange={addFiles}/></label></div><p className="photo-storage-note">Images stay in this browser. Up to 8 MB per image; storage availability depends on your device.</p>{photos.length?<div className="evidence-grid">{photos.map(photo=><PhotoThumb key={photo.id} photo={photo} onRemove={remove} onToggleInclude={toggleReport}/>)}</div>:<div className="photo-empty"><ImagePlus size={24}/><b>No viewing photos yet.</b><span>Evidence can make follow-up conversations more specific.</span></div>}</section>;
}
function PrintPhoto({photo}:{photo:InspectionPhoto}) {
 const [url,setUrl]=useState('');
 useEffect(()=>{const next=URL.createObjectURL(photo.blob);setUrl(next);return()=>URL.revokeObjectURL(next)},[photo.blob]);
 return <figure className="print-photo">{url&&<img src={url} alt={photo.caption||photo.name}/>}<figcaption>{photo.caption||photo.name} · {shortDate(photo.createdAt.slice(0,10))}</figcaption></figure>;
}
function PrintReport({active,answers}:{active:PropertyRecord;answers:InspectionAnswer[]}) {
 const [costs,setCosts]=useState<PropertyCost[]>([]);
 const [notes,setNotes]=useState<InspectionNote[]>([]);
 const [photos,setPhotos]=useState<InspectionPhoto[]>([]);
 const [evidence,setEvidence]=useState<EvidenceRecord[]>([]);
 const [loadError,setLoadError]=useState('');
 useEffect(()=>{let cancelled=false;Promise.all([getCosts(active.id),getNotes(active.id),getPhotos(active.id),getEvidence(active.id)]).then(([c,n,p,e])=>{if(!cancelled){setCosts(c);setNotes(n);setPhotos(p);setEvidence(e)}}).catch(()=>{if(!cancelled)setLoadError('Some report details could not be loaded. Reopen the report and try again.')});return()=>{cancelled=true}},[active.id]);
 const answerFor=(id:string)=>answers.find(a=>a.itemId===id);
 const all=[...CHECKLIST.flatMap(section=>section.items), ...(active.personalisedChecklist ?? [])];
 const answered=answers.filter(a=>a.status!=='not_checked').length;
 const concerns=answers.filter(a=>a.status==='concern').length;
 const summary=summarizeCosts(active,costs);
 return <section className="print-report"><div className="print-brand">GOOD GROUND <span>INSPECTION RECORD</span></div><h1>{active.name}</h1><p>{active.address}</p><div className="print-meta"><span><b>Property type</b>{active.propertyType} · {active.bedrooms===0?'Studio':active.bedrooms+' bedroom(s)'}</span><span><b>Viewing date</b>{shortDate(active.inspectionDate)}</span><span><b>Advertised rent</b>{money(active.rentAmount)} · {rentPeriodLabel(active.rentDuration,active.rentPeriodMonths)}</span><span><b>Monthly rent equivalent</b>{money(summary?.rentMonthly??rentMonthlyEquivalent(active.rentAmount,active.rentDuration,active.rentPeriodMonths))}</span><span><b>Checks answered</b>{answered} of {all.length}</span><span><b>Concerns recorded</b>{concerns}</span></div>
 <div className="print-section"><h2>Cost summary</h2>{summary&&<><div className="print-item"><span>Rent payment for advertised period</span><b>{money(summary.rentDueNow)}</b></div><div className="print-item"><span>Other upfront cash (including refundable deposits)</span><b>{money(summary.upfrontTotal)}</b></div><div className="print-item"><span>Of which refundable deposits</span><b>{money(summary.refundableUpfront)}</b></div><div className="print-item"><span>Non-refundable upfront payments</span><b>{money(summary.nonRefundableUpfront)}</b></div><div className="print-item"><span>Estimated cash due at start</span><b>{money(summary.cashDueAtStart)}</b></div><div className="print-item"><span>Recurring charges, monthly equivalent</span><b>{money(summary.recurringMonthly)}</b></div><div className="print-item"><span>Rent + recurring charges, monthly equivalent</span><b>{money(summary.monthlyEquivalentTotal)}</b></div></>}{costs.map(cost=><div className="print-item" key={cost.id}><span>{cost.label}{cost.refundable?' (refundable deposit)':''} · {cost.kind==='upfront'?'upfront':cost.frequency}</span><b>{money(cost.amount)}{cost.note?' · '+cost.note:''}</b></div>)}</div>
 {CHECKLIST.map(section=><div className="print-section" key={section.section}><h2>{section.section}</h2>{section.items.map(item=>{const response=answerFor(item.id);const status=response?.status??'not_checked';return <div className="print-item print-item-with-note" key={item.id}><span>{item.label}{response?.note?<small>{response.note}</small>:null}</span><b>{statusText[status]}</b></div>})}</div>)}
 {active.personalisedChecklist?.length ? <div className="print-section"><h2>Tailored inspection checks</h2>{active.personalisedChecklist.map(item=>{const response=answerFor(item.id);const status=response?.status??'not_checked';return <div className="print-item print-item-with-note" key={item.id}><span><b>{item.label}</b><small>{item.help}</small><small>Ask: {item.question}</small><small>Evidence: {item.evidence}</small>{response?.note?<small>{response.note}</small>:null}</span><b>{statusText[status]}</b></div>})}</div> : null}
 <div className="print-section"><h2>Questions and repair follow-ups</h2>{notes.length?notes.map(note=><div className="print-note" key={note.id}><b>{note.question}</b><p>{note.answer||'No answer recorded yet.'}</p><small>{note.resolved?'Marked as answered':'Still unresolved'}</small></div>):<p>No follow-up questions recorded.</p>}</div>
 <div className="print-section"><h2>Property notes</h2><p>{active.notes.trim()||'No general property notes recorded.'}</p></div>
 {loadError&&<p role="alert">{loadError}</p>}
 <div className="print-section"><h2>Supporting documents and records ({evidence.length})</h2>{evidence.length?evidence.map(item=><div className="print-note" key={item.id}><b>{item.name}</b><p>{item.description||'No additional description recorded.'}</p><small>{item.kind==='document'?'Document attached':item.kind==='link'?'Original link saved':'Written record'} · {shortDate(item.capturedAt)}{item.source?' · Source: '+item.source:''}</small>{item.url?<p>{item.url}</p>:null}</div>):<p>No supporting documents or written records saved for this property.</p>}</div>
 <div className="print-section"><h2>Selected photo evidence ({photos.filter(photo=>photo.includeInReport!==false).length})</h2>{photos.some(photo=>photo.includeInReport!==false)?<div className="print-photo-grid">{photos.filter(photo=>photo.includeInReport!==false).map(photo=><PrintPhoto key={photo.id} photo={photo}/>)}</div>:<p>No photos selected for this report. Select evidence in the photos section before printing.</p>}</div>
 <p className="print-disclaimer">This record reflects observations entered by the renter. It is not a building inspection certificate, legal opinion, landlord identity verification, or guarantee of safety. “Looks okay” means no obvious concern was recorded at the time; it does not confirm hidden conditions. Items marked “Not checked” remain unknown. Amounts are based on information entered and should be confirmed with the property representative.</p><p className="print-generated">Generated by Good Ground on {new Date().toLocaleString('en-NG')}</p></section>;
}

type CostDraft = { id?: string; label: string; amount: string; kind: 'upfront'|'recurring'; frequency: 'once'|'monthly'|'yearly'; refundable: boolean; note: string };
const emptyDraft: CostDraft = { label:'', amount:'', kind:'upfront', frequency:'once', refundable:false, note:'' };

function CostsView({active,onCreate,onSaveBudget,onToast}:{active:PropertyRecord|null;onCreate:()=>void;onSaveBudget:(budget?:number)=>Promise<void>;onToast:(m:string)=>void}) {
 const [costs,setCosts] = useState<PropertyCost[]>([]);
 const [draft,setDraft] = useState<CostDraft|null>(null);
 const [costError,setCostError] = useState('');
 const activeId = active?.id;
 useEffect(() => { let cancelled=false; setCosts([]); setDraft(null); if(activeId) getCosts(activeId).then(items=>{if(!cancelled)setCosts(items)}).catch(()=>setCostError('Could not load saved costs.')); return ()=>{cancelled=true}; },[activeId]);
 if(!active) return <><PageHeading eyebrow="Money, without surprises" title="Cost breakdown" description="Rent is one line in the budget. Get the full payment picture before committing." /><div className="empty-state"><div className="empty-illustration"><Wallet size={30}/></div><h3>Choose a property first</h3><p>Cost breakdowns are kept separately for each place you’re considering.</p><button className="button-primary" onClick={onCreate}><Plus size={17}/> Add property</button></div></>;
 const property = active;
 const summary = summarizeCosts(property, costs)!;
 const yearlyRent = summary.rentMonthly*12;
 const has = (label:string) => costs.some(c=>c.label.trim().toLowerCase()===label.toLowerCase());
 const presets: Array<{label:string;hint:string;draft:CostDraft}> = [
  { label:'Agency fee', hint:'10% of a year’s rent', draft:{...emptyDraft,label:'Agency fee',amount:String(Math.round(yearlyRent*0.1)),note:'Usually quoted as a percentage of a year’s rent. Confirm the figure.'} },
  { label:'Legal fee', hint:'10% of a year’s rent', draft:{...emptyDraft,label:'Legal fee',amount:String(Math.round(yearlyRent*0.1)),note:'Ask what the legal fee covers and who drafts the agreement.'} },
  { label:'Caution deposit', hint:'Refundable', draft:{...emptyDraft,label:'Caution deposit',refundable:true,note:'Ask the conditions for getting it back.'} },
  { label:'Service charge', hint:'Yearly', draft:{...emptyDraft,label:'Service charge',kind:'recurring' as const,frequency:'yearly' as const} },
  { label:'Estate dues', hint:'Monthly', draft:{...emptyDraft,label:'Estate dues',kind:'recurring' as const,frequency:'monthly' as const} },
 ].filter(p=>!has(p.label));
 async function submit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault(); if(!draft) return;
  const amount=Number(draft.amount); const label=draft.label.trim();
  if(!label || !Number.isFinite(amount) || amount<=0) { setCostError('Enter a payment name and an amount above zero.'); return; }
  const item:PropertyCost={ id:draft.id ?? newId(), propertyId:property.id, label, amount:Math.round(amount), kind:draft.kind, frequency:draft.kind==='upfront'?'once':draft.frequency, refundable:draft.kind==='upfront'&&draft.refundable, note:draft.note.trim() };
  try { await saveCost(item); setCosts(old=>draft.id?old.map(c=>c.id===item.id?item:c):[...old,item]); setDraft(null); setCostError(''); onToast(draft.id?label+' updated.':label+' added.'); }
  catch { setCostError('This cost could not be saved. Try again.'); }
 }
 async function remove(item:PropertyCost) { try { await removeCost(item.id); setCosts(old=>old.filter(c=>c.id!==item.id)); if(draft?.id===item.id) setDraft(null); } catch { setCostError('This cost could not be removed.'); } }
 const cash = summary.cashDueAtStart || 1;
 const segments = [
  { key:'rent', label:'Rent', value:summary.rentDueNow },
  { key:'fees', label:'Fees and other non-refundable', value:summary.nonRefundableUpfront },
  { key:'deposit', label:'Refundable deposits', value:summary.refundableUpfront },
 ];
 return <><PageHeading eyebrow="Money, without surprises" title="Cost breakdown" description="Rent is one line in the budget. Get the full payment picture before committing." />
 <div className="costs-property-strip"><div className="property-thumb thumb-1"><House size={23}/></div><div><b>{property.name}</b><span><MapPin size={13}/>{property.address}</span></div><span className="selected-label">Selected property</span></div>
 {costError&&<div className="alert-error" role="alert"><span>{costError}</span><button onClick={()=>setCostError('')} aria-label="Dismiss"><X size={15}/></button></div>}
 <section className="cash-hero">
  <div><span className="eyebrow">Estimated cash due at the start</span><strong className="cash-figure">{money(summary.cashDueAtStart)}</strong><p>Advertised rent plus the upfront payments recorded below. Confirm the actual due dates.</p></div>
  <div className="cash-bar" role="img" aria-label={segments.map(x=>x.label+' '+money(x.value)).join(', ')}>{segments.map(x=>x.value>0&&<span key={x.key} className={'seg seg-'+x.key} style={{flexGrow:x.value/cash}}/>)}</div>
  <ul className="cash-legend">{segments.map(x=><li key={x.key}><i className={'seg-'+x.key}/><span>{x.label}</span><b>{money(x.value)}</b></li>)}</ul>
 </section>
 <div className="costs-layout"><section className="panel cost-summary-panel"><span className="eyebrow">Monthly picture</span><h2>What it costs to live there.</h2>
  <div className="cost-total"><span>Advertised rent</span><strong>{money(property.rentAmount)}</strong><small>{rentPeriodLabel(property.rentDuration,property.rentPeriodMonths)}. Confirm the payment schedule.</small></div>
  <div className="cost-total"><span>Rent, monthly equivalent</span><strong>{money(summary.rentMonthly)}</strong><small>The advertised rent spread over its period</small></div>
  <div className="cost-total"><span>Recurring charges, monthly equivalent</span><strong>{money(summary.recurringMonthly)}</strong><small>Yearly charges are divided by 12</small></div>
  <div className="cost-total cost-total-highlight"><span>Rent and recurring charges, monthly</span><strong>{money(summary.monthlyEquivalentTotal)}</strong><small>For budgeting. Not necessarily the amount due each month.</small></div>
  <AffordabilityCard monthlyCost={summary.monthlyEquivalentTotal} monthlyBudget={property.monthlyBudget} onSave={onSaveBudget}/>
  <div className="cost-tip"><Banknote size={19}/><span><b>Ask for a written breakdown.</b> Confirm which payments are refundable and who receives each one.</span></div></section>
 <section className="panel cost-list-panel"><div className="panel-head"><div><span className="eyebrow">Payments to clarify</span><h2>Fees and deposits</h2></div><button className="icon-button subtle" onClick={()=>setDraft(draft&&!draft.id?null:{...emptyDraft})} aria-label="Add a cost" aria-expanded={!!draft&&!draft.id}><Plus size={18}/></button></div>
  {presets.length>0&&!draft&&<div className="cost-presets"><span>Quick add</span>{presets.map(p=><button key={p.label} className="preset-chip" onClick={()=>setDraft(p.draft)}><Plus size={13}/>{p.label}<small>{p.hint}</small></button>)}</div>}
  {draft&&<form className="cost-entry-form" onSubmit={submit}><span className="eyebrow">{draft.id?'Edit payment':'New payment'}</span><label>Payment name<input value={draft.label} onChange={e=>setDraft({...draft,label:e.target.value})} required placeholder="e.g. Caution deposit" maxLength={90} autoFocus={!draft.label}/></label><label>Amount in naira<div className="money-input"><span>₦</span><input value={draft.amount} onChange={e=>setDraft({...draft,amount:e.target.value})} type="number" min="1" step="1" required placeholder="e.g. 150000" autoFocus={!!draft.label&&!draft.amount}/></div></label><div className="form-row"><label>Payment type<select value={draft.kind} onChange={e=>{const kind=e.target.value as CostDraft['kind'];setDraft({...draft,kind,frequency:kind==='upfront'?'once':draft.frequency==='once'?'monthly':draft.frequency,refundable:kind==='upfront'&&draft.refundable})}}><option value="upfront">Upfront, one time</option><option value="recurring">Recurring</option></select></label>{draft.kind==='recurring'?<label>How often<select value={draft.frequency} onChange={e=>setDraft({...draft,frequency:e.target.value as CostDraft['frequency']})}><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label>:<label className="check-label refundable-toggle"><input type="checkbox" checked={draft.refundable} onChange={e=>setDraft({...draft,refundable:e.target.checked})}/> Refundable deposit</label>}</div><label>Notes (optional)<input value={draft.note} onChange={e=>setDraft({...draft,note:e.target.value})} placeholder="Who receives it? What was agreed?" maxLength={300}/></label><div className="modal-actions"><button type="button" className="button-secondary" onClick={()=>setDraft(null)}>Cancel</button><button type="submit" className="button-primary">{draft.id?'Save changes':'Save payment'}</button></div></form>}
  {costs.length===0&&!draft?<div className="cost-list-empty"><div className="empty-illustration"><Wallet size={26}/></div><h3>No other payments yet.</h3><p>Use quick add above, or record each fee from the agent’s written breakdown.</p></div>:<div className="cost-items-list">{[...costs].sort((x,y)=>x.kind===y.kind?y.amount-x.amount:x.kind==='upfront'?-1:1).map(item=><div className={'cost-item-row'+(draft?.id===item.id?' is-editing':'')} key={item.id}><div className={'cost-item-icon'+(item.refundable?' is-refundable':item.kind==='recurring'?' is-recurring':'')}>{item.refundable?<ArrowDownRight size={17}/>:item.kind==='recurring'?<Clock3 size={17}/>:<Banknote size={17}/>}</div><div className="cost-item-copy"><b>{item.label}</b><span>{item.kind==='upfront'?'Upfront, one time':'Recurring, '+item.frequency}</span>{item.note&&<small>{item.note}</small>}{item.refundable&&<div className="cost-badges"><span>Refundable deposit</span></div>}</div><div className="cost-item-price"><b>{money(item.amount)}</b><button className="icon-button tiny" onClick={()=>setDraft({id:item.id,label:item.label,amount:String(item.amount),kind:item.kind,frequency:item.frequency,refundable:item.refundable,note:item.note})} aria-label={'Edit '+item.label}><Pencil size={14}/></button><button className="icon-button tiny danger" onClick={()=>remove(item)} aria-label={'Remove '+item.label}><Trash2 size={14}/></button></div></div>)}</div>}
 </section></div></>;
}

type CompareDetail = {answers:InspectionAnswer[];costs:PropertyCost[];notes:InspectionNote[]};
type CompareRow = { label:string; best?:'low'; value?:(p:PropertyRecord)=>number; cell:(p:PropertyRecord)=>ReactNode };
function CompareView({properties:all,onOpen,onCreate}:{properties:PropertyRecord[];onOpen:(p:PropertyRecord)=>void;onCreate:()=>void}) {
 const [details,setDetails]=useState<Record<string,CompareDetail>>({});
 const [loadError,setLoadError]=useState('');
 const [hideRuledOut,setHideRuledOut]=useState(true);
 useEffect(()=>{let cancelled=false;Promise.all(all.map(async p=>({id:p.id,answers:await getAnswers(p.id),costs:await getCosts(p.id),notes:await getNotes(p.id)}))).then(items=>{if(!cancelled)setDetails(Object.fromEntries(items.map(item=>[item.id,{answers:item.answers,costs:item.costs,notes:item.notes}])))}).catch(()=>{if(!cancelled)setLoadError('Some saved inspection details could not be loaded. Refresh and try again.');});return()=>{cancelled=true}},[all]);
 const ruledOut=all.filter(p=>p.decisionStatus==='ruled_out').length;
 const properties=hideRuledOut&&all.length-ruledOut>=2?all.filter(p=>p.decisionStatus!=='ruled_out'):all;
 const totalChecks=CHECKLIST.flatMap(section=>section.items).length;
 const sum=(p:PropertyRecord)=>summarizeCosts(p,details[p.id]?.costs??[])!;
 const answersOf=(p:PropertyRecord)=>details[p.id]?.answers??[];
 const notesOf=(p:PropertyRecord)=>details[p.id]?.notes??[];
 const unchecked=(p:PropertyRecord)=>Math.max(0,totalChecks+(p.personalisedChecklist?.length??0)-answersOf(p).filter(x=>x.status!=='not_checked').length);
 const rows:CompareRow[]=[
  {label:'Advertised rent',cell:p=><><strong>{money(p.rentAmount)}</strong><small>{rentPeriodLabel(p.rentDuration,p.rentPeriodMonths)}</small></>},
  {label:'Monthly rent equivalent',best:'low',value:p=>sum(p).rentMonthly,cell:p=><><strong>{money(sum(p).rentMonthly)}</strong><small>Normalised for comparison</small></>},
  {label:'Estimated cash due at start',best:'low',value:p=>sum(p).cashDueAtStart,cell:p=><><strong>{money(sum(p).cashDueAtStart)}</strong><small>Rent and recorded upfront costs</small></>},
  {label:'Non-refundable upfront',best:'low',value:p=>sum(p).nonRefundableUpfront,cell:p=><><strong>{money(sum(p).nonRefundableUpfront)}</strong><small>Fees you will not get back</small></>},
  {label:'Refundable deposits',cell:p=><><strong>{money(sum(p).refundableUpfront)}</strong><small>Payable now, refundable on terms</small></>},
  {label:'Monthly, incl. recurring',best:'low',value:p=>sum(p).monthlyEquivalentTotal,cell:p=><><strong>{money(sum(p).monthlyEquivalentTotal)}</strong><small>{money(sum(p).recurringMonthly)} of recurring charges</small></>},
  {label:'Budget fit',cell:p=>{const a=assessAffordability(sum(p).monthlyEquivalentTotal,p.monthlyBudget);return a?<><strong className={a.status==='over_budget'?'compare-concern':'compare-within'}>{a.status==='over_budget'?'Over budget':'Within budget'}</strong><small>{a.status==='over_budget'?money(Math.abs(a.remaining))+' above budget':money(a.remaining)+' remaining'}</small></>:<small>Set a budget in costs</small>}},
  {label:'Concerns flagged',cell:p=><><strong className={answersOf(p).some(x=>x.status==='concern')?'compare-concern':''}>{answersOf(p).filter(x=>x.status==='concern').length}</strong><small>{unchecked(p)} checks still unknown</small></>},
  {label:'Questions still open',cell:p=><><strong>{notesOf(p).filter(n=>!n.resolved).length}</strong><small>{notesOf(p).filter(n=>!n.answer.trim()).length} without an answer</small></>},
  {label:'Unresolved repair promises',cell:p=><><strong>{notesOf(p).filter(n=>/repair|fix|replace|maintenance|leak|plumb|electric|paint|work/i.test(n.question+' '+n.answer)&&!n.resolved).length}</strong><small>From follow-up wording</small></>},
  {label:'Type and bedrooms',cell:p=><>{p.propertyType} · {p.bedrooms===0?'Studio':p.bedrooms+' bed'}</>},
  {label:'Viewing date',cell:p=><>{shortDate(p.inspectionDate)}</>},
  {label:'Decision status',cell:p=><span className={'dossier-status status-'+(p.decisionStatus??'considering')}>{decisionLabel[p.decisionStatus??'considering']}</span>},
  {label:'Listing source',cell:p=><>{p.listingSource||'Not recorded'}{p.listingUrl&&<small><a href={p.listingUrl} target="_blank" rel="noreferrer">Open original listing</a></small>}</>},
  {label:'Agent or contact',cell:p=><>{p.contactName||'Not recorded'}{p.contactPhone&&<small>{p.contactPhone}</small>}</>},
 ];
 const loaded=properties.every(p=>details[p.id]);
 function bestIds(row:CompareRow){ if(!row.value||!loaded||properties.length<2) return new Set<string>(); const vals=properties.map(p=>[p.id,row.value!(p)] as const); const min=Math.min(...vals.map(v=>v[1])); if(vals.every(v=>v[1]===min)) return new Set<string>(); return new Set(vals.filter(v=>v[1]===min).map(v=>v[0])); }
 return <><PageHeading eyebrow="A clearer side by side" title="Compare your options" description="Upfront cash, ongoing costs, what you observed and what still needs an answer." action={ruledOut>0&&all.length-ruledOut>=2?<label className="toggle-field"><input type="checkbox" checked={hideRuledOut} onChange={e=>setHideRuledOut(e.target.checked)}/><span>Hide {ruledOut} ruled out</span></label>:undefined}/>{loadError&&<div className="alert-error" role="alert">{loadError}</div>}{all.length<2?<div className="empty-state"><div className="empty-illustration"><SlidersHorizontal size={30}/></div><h3>Two properties make a comparison.</h3><p>Add at least two places to compare rent, cash needed, inspection concerns and open questions side by side.</p><button className="button-primary" onClick={onCreate}><Plus size={17}/> Add property</button></div>:<div className="compare-table-wrap"><table className="compare-table"><thead><tr><th>Detail</th>{properties.map(p=><th key={p.id}><button className="compare-property-name" onClick={()=>onOpen(p)}>{p.name}<ArrowUpRightFallback/></button><small>{p.address}</small></th>)}</tr></thead><tbody>
 {rows.map(row=>{const best=bestIds(row);return <tr key={row.label}><th>{row.label}</th>{properties.map(p=><td key={p.id} className={best.has(p.id)?'is-best':undefined}>{row.cell(p)}{best.has(p.id)&&<span className="best-tag">Lowest</span>}</td>)}</tr>})}
 <tr><th>Viewing record</th>{properties.map(p=><td key={p.id}><button className="table-action" onClick={()=>onOpen(p)}>Open inspection <ArrowRight size={14}/></button></td>)}</tr>
 </tbody></table><p className="small-disclaimer">“Lowest” marks the smallest recorded amount in a money row. It is not a recommendation, and concerns are never ranked, because a place with nothing checked has no concerns yet. A blank or unchecked item is unknown, not a clean bill of health. Repair promises are inferred from follow-up wording, so keep agreements in writing.</p></div>}</>;
}

function ArrowUpRightFallback() { return <ArrowRight size={14}/>; }

function SettingsView({onExport,onImport,onDeleteAll,count}:{onExport:()=>void;onImport:(file:File)=>void;onDeleteAll:()=>void;count:number}) {
 return <><PageHeading eyebrow="Privacy and practicalities" title="Your data, your call." description="Keep a local copy, download a backup, and stay in control of your records."/><div className="settings-grid"><section className="panel settings-panel"><span className="settings-icon"><ShieldCheck size={22}/></span><h2>Stored on this device</h2><p>Your property details, checklist answers, costs, notes, photos, and evidence records are saved in this browser. You can keep using the app without creating an account.</p><ul><li>Your records will not automatically appear on another device.</li><li>Clearing browser data may remove your local records.</li><li>Anyone who can use this browser on this device may be able to see them.</li></ul><div className="backup-actions"><button className="button-primary" onClick={onExport}><FileText size={16}/> Download a backup</button><label className="button-secondary import-backup">Restore from a backup<input type="file" accept="application/json,.json" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)onImport(file);e.currentTarget.value='';}}/></label></div><span className="settings-count">{count} {count===1?'property':'properties'} currently saved in this browser</span><div className="danger-zone"><h3>Delete all local data</h3><p>Erase all saved properties, inspection responses, costs, notes, photos, and attached evidence from this browser. This does not delete files you have exported.</p><button className="button-secondary danger-action" onClick={onDeleteAll}>Delete all local data</button></div></section><section className="panel settings-panel"><span className="settings-icon"><ClipboardCheck size={22}/></span><h2>What this tool can’t verify</h2><p>Good Ground is a decision-support tool, not an inspection certificate, legal service, or landlord verification service.</p><ul><li>It cannot guarantee structural safety or detect hidden defects.</li><li>It cannot confirm a person’s authority to rent a property.</li><li>It cannot replace professional building, legal, or financial advice.</li></ul></section></div><div className="bottom-note"><div className="note-icon"><CircleHelp size={19}/></div><p><b>Keep control of your copies.</b> Exported backup files can contain addresses, personal notes, costs, and photo evidence. Store them privately and delete copies you no longer need.</p></div></>;
}


export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  useEffect(() => {
    const metadata: Record<string, { title: string; description: string }> = {
      '/': { title: 'Good Ground | Make a better move with the full picture', description: 'Assess rental properties, record inspection evidence, understand upfront and recurring costs, and compare housing options with Good Ground.' },
      '/app': { title: 'Your housing workspace | Good Ground', description: 'Organise property details, inspection checks, costs, questions, photo evidence, and monthly housing budget comparisons.' },
      '/inspection-checklist': { title: 'Rental viewing checklist for Nigeria | Good Ground', description: 'A practical rental viewing checklist for assessing building condition, damp, cracks, water, electricity, ventilation, access, security and tenancy details.' },
      '/contact': { title: 'Contact Good Ground', description: 'Get in touch with Good Ground about product questions, feedback, or the rental inspection checklist.' },
      '/privacy': { title: 'Privacy policy | Good Ground', description: 'Understand how Good Ground handles locally stored property details, inspection notes, photos, and exported backups.' },
      '/terms': { title: 'Terms of use | Good Ground', description: 'Read the terms, intended use, and limitations of the Good Ground rental decision-support tool.' },
    };
    const current = metadata[path] ?? (path.startsWith('/app/') ? metadata['/app'] : metadata['/']);
    const isWorkspace = path === '/app' || path.startsWith('/app/');
    const canonicalUrl = new URL(path, document.querySelector('link[rel="canonical"]')?.getAttribute('href') || window.location.origin).href;
    document.title = current.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', current.description);
    document.querySelector('meta[name="robots"]')?.setAttribute('content', isWorkspace ? 'noindex, nofollow, noarchive' : 'index, follow, max-image-preview:large');
    document.querySelector('meta[name="googlebot"]')?.setAttribute('content', isWorkspace ? 'noindex, nofollow, noarchive' : 'index, follow, max-image-preview:large');
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', current.title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', current.description);
    document.querySelector('meta[property="og:url"]')?.setAttribute('content', canonicalUrl);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', current.title);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', current.description);
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', canonicalUrl);
  }, [path]);
  if (path === '/app' || path.startsWith('/app/')) return <WorkspaceApp />;
  return <MarketingSite path={path} />;
}
