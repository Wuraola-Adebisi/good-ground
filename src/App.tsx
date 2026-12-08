import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { Camera, ImagePlus, ArrowDownRight, ArrowLeft, ArrowRight, Banknote, Building2, CalendarDays, Check, CheckCircle2, ChevronDown, CircleHelp, ClipboardCheck, Clock3, FileText, Home, House, MapPin, Pencil, Plus, Search, ShieldCheck, SlidersHorizontal, Trash2, Wallet, X } from 'lucide-react';
import { FloorPlan, HouseTile, Glyph } from './Art';
import { Words, useReveal } from './Motion';
import { deleteAllData, deleteProperty, getAnswers, getCosts, getEvidence, getNotes, getPhotos, getProperties, importBackupData, removeCost, removeNote, removePhoto, saveAnswer, saveCost, saveNote, savePhoto, saveProperty } from './db';
import { CHECKLIST, type CheckStatus, type EvidenceRecord, type InspectionAnswer, type InspectionNote, type InspectionPhoto, type PersonalisedCheck, type PropertyCost, type PropertyRecord } from './types';
import PersonalisedChecklistBuilder from './PersonalisedChecklistBuilder';
import './personalised-checklist.css';
import MarketingSite from './MarketingSite';
import AffordabilityCard from './AffordabilityCard';
import EvidenceRegister from './EvidenceRegister';
import { assessAffordability, rentMonthlyEquivalent, rentPeriodLabel, summarizeCosts } from './finance';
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
  const active = properties.find(p => p.id === activeId) ?? null;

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
    url.searchParams.delete('start');
    window.history.replaceState(window.history.state, '', url);
    setShowCreate(true);
  }, []);
  useEffect(() => {
    if (!showCreate) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowCreate(false);
        setEditingProperty(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCreate]);
  useEffect(() => {
    if (!activeId) { setAnswers([]); return; }
    let cancelled = false;
    getAnswers(activeId).then(a => { if (!cancelled) setAnswers(a); }).catch(() => setError('Could not load inspection details from this browser.'));
    return () => { cancelled = true; };
  }, [activeId, properties]);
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
    if (!name || !address || !Number.isFinite(rentAmount) || rentAmount <= 0 || !Number.isInteger(bedrooms) || bedrooms < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(inspectionDate) || Number.isNaN(Date.parse(inspectionDate + 'T00:00:00')) || (rentDuration === 'custom' && (!Number.isInteger(customMonths) || customMonths < 1 || customMonths > 120))) { setError('Enter a property name, address, positive rent amount, valid bedroom count, viewing date, and a custom rental period between 1 and 120 months if selected.'); return; }
    const now = new Date().toISOString();
    if (listingUrl && !/^https?:\/\//i.test(listingUrl)) { setError('Enter a complete listing link beginning with https:// or http://.'); return; }
    const item: PropertyRecord = { ...(editingProperty ?? {} as PropertyRecord), id: editingProperty?.id ?? newId(), name, address, propertyType: String(form.get('propertyType') || 'Flat'), bedrooms, listingSource, listingUrl, contactName, contactPhone, decisionStatus, rentAmount, rentDuration, rentPeriodMonths: rentDuration === 'custom' ? customMonths : undefined, inspectionDate, createdAt: editingProperty?.createdAt ?? now, updatedAt: now, notes: String(form.get('notes') || '').trim() };
    try {
      await saveProperty(item);
      await refresh();
      setActiveId(item.id);
      setShowCreate(false);
      setEditingProperty(null);
      setView('inspection');
      setToast(editingProperty ? 'Property details updated. Your checklist, costs, notes, and photos are unchanged.' : 'Property added. Start with what you can observe.');
      window.setTimeout(() => setToast(''), 3000);
    } catch { setError('This property could not be saved. Your browser may be out of storage space.'); }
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
    try { await saveProperty(updated); setProperties(previous => previous.map(property => property.id === propertyId ? updated : property)); setToast('Your tailored checks have been added to this inspection.'); window.setTimeout(() => setToast(''), 3000); }
    catch { throw new Error('The tailored checklist could not be saved. Please try again.'); }
  }

  async function updateMonthlyBudget(monthlyBudget?: number) {
    if (!active) return;
    const updated: PropertyRecord = { ...active, monthlyBudget, updatedAt: new Date().toISOString() };
    try {
      await saveProperty(updated);
      setProperties(previous => previous.map(property => property.id === updated.id ? updated : property));
      setToast('Monthly housing budget saved.');
      window.setTimeout(() => setToast(''), 3000);
    } catch {
      throw new Error('The monthly housing budget could not be saved.');
    }
  }

  async function removeActive() {
    if (!active || !window.confirm('Delete this property and its inspection notes, costs, and checklist responses from this browser? This cannot be undone.')) return;
    try { await deleteProperty(active.id); setActiveId(''); await refresh(); setView('properties'); }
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
  function startCreate() { setEditingProperty(null); setRentDurationDraft('year'); setShowCreate(true); }
  function startEdit(property: PropertyRecord) { setEditingProperty(property); setRentDurationDraft(property.rentDuration); setShowCreate(true); }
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
      setToast('Backup imported. Review the merged records before relying on them.');
      window.setTimeout(() => setToast(''), 3500);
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
      setToast('Backup created. Keep it somewhere private and secure.');
      window.setTimeout(() => setToast(''), 3500);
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
          {view === 'overview' && <Overview properties={properties} active={active} answered={answered} concerns={concerns} progress={progress} total={allItems.length} onCreate={() => setShowCreate(true)} onNavigate={navigate} onOpen={startInspection}/>}
          {view === 'properties' && <PropertiesView properties={filtered} search={search} setSearch={setSearch} onCreate={startCreate} onEdit={startEdit} onOpen={startInspection} onDelete={async p => { if(window.confirm('Delete ' + p.name + ' and all its local inspection data?')) { try { await deleteProperty(p.id); await refresh(); } catch { setError('This property and its local records could not be deleted. Try again.'); } } }}/>}
          {view === 'inspection' && <InspectionView active={active} answers={answers} onCreate={startCreate} onEdit={startEdit} onAnswer={updateAnswer} onSaveChecklist={checks => active ? savePersonalisedChecklist(active.id, checks) : Promise.resolve()} onBack={() => navigate('properties')} onDelete={removeActive}/>}
          {view === 'costs' && <CostsView active={active} onCreate={startCreate} onSaveBudget={updateMonthlyBudget}/>}
          {view === 'compare' && <CompareView properties={properties} onOpen={startInspection} onCreate={startCreate}/>}
          {view === 'settings' && <SettingsView onExport={exportData} onImport={importData} onDeleteAll={async () => { if(!window.confirm('Permanently delete every property, checklist response, cost, note, and photo saved in this browser? Export a backup first if you may need these records. This cannot be undone.')) return; try { await deleteAllData(); setProperties([]); setActiveId(''); setAnswers([]); setView('overview'); setToast('All local property data and photos have been deleted.'); } catch { setError('Could not delete all local data. Please try again.'); } }} count={properties.length}/>}
        </div>}
      </main>
      <footer className="page-footer"><span>Good Ground <span className="footer-dot">•</span> Make a better move.</span><span className="workspace-footer-links"><a href="/">Home</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><span>Decision support, not a property safety certification.</span></span></footer>
        {showCreate && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if(e.target === e.currentTarget) { setShowCreate(false); setEditingProperty(null); } }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="create-title"><div className="modal-head"><div><span className="eyebrow">{editingProperty ? 'Edit property' : 'New property'}</span><h2 id="create-title">{editingProperty ? 'Correct the property details.' : 'Let’s get the details down.'}</h2><p>{editingProperty ? 'Update the details without losing the inspection record.' : 'Add the basics now. You can fill in the rest while inspecting.'}</p></div><button className="icon-button" onClick={() => { setShowCreate(false); setEditingProperty(null); }} aria-label="Close"><X size={20}/></button></div><form onSubmit={createProperty} className="create-form"><label>Property name <input name="name" defaultValue={editingProperty?.name ?? ''} placeholder="e.g. Flat on Awolowo Road" required autoFocus maxLength={90}/></label><label>Address or area <input name="address" defaultValue={editingProperty?.address ?? ''} placeholder="Street, neighbourhood, city" required maxLength={180}/></label><div className="form-row"><label>Property type<select name="propertyType" defaultValue={editingProperty?.propertyType ?? 'Flat'}><option>Flat</option><option>Self-contained</option><option>Duplex</option><option>Room</option><option>Terrace</option><option>Bungalow</option><option>Shared apartment</option><option>Other</option></select></label><label>Bedrooms<select name="bedrooms" defaultValue={String(editingProperty?.bedrooms ?? 1)}><option value="0">Studio / none</option><option value="1">1 bedroom</option><option value="2">2 bedrooms</option><option value="3">3 bedrooms</option><option value="4">4+ bedrooms</option></select></label></div><div className="form-row"><label>Listing source (optional)<input name="listingSource" defaultValue={editingProperty?.listingSource ?? ''} placeholder="e.g. Property website, agent, referral" maxLength={100}/></label><label>Decision status<select name="decisionStatus" defaultValue={editingProperty?.decisionStatus ?? 'considering'}><option value="considering">Considering</option><option value="viewed">Viewed</option><option value="shortlisted">Shortlisted</option><option value="ruled_out">Ruled out</option><option value="secured">Secured</option></select></label></div><label>Listing link (optional)<input name="listingUrl" type="url" defaultValue={editingProperty?.listingUrl ?? ''} placeholder="https://…" maxLength={500}/></label><div className="form-row"><label>Agent / contact name (optional)<input name="contactName" defaultValue={editingProperty?.contactName ?? ''} placeholder="Name of the person you spoke to" maxLength={100}/></label><label>Contact phone (optional)<input name="contactPhone" type="tel" defaultValue={editingProperty?.contactPhone ?? ''} placeholder="Phone number" maxLength={40}/></label></div><label>Advertised rent <div className="money-input"><span>₦</span><input name="rentAmount" type="number" min="1" step="1" defaultValue={editingProperty?.rentAmount ?? ''} placeholder="e.g. 1800000" required/></div></label><div className="form-row"><label>Rent period<select name="rentDuration" value={rentDurationDraft} onChange={e=>setRentDurationDraft(e.target.value as PropertyRecord['rentDuration'])}><option value="month">Per month</option><option value="quarter">Every 3 months</option><option value="half_year">Every 6 months</option><option value="year">Per year</option><option value="custom">Custom period</option></select></label>{rentDurationDraft==='custom'&&<label>Custom rental period (months)<input name="rentPeriodMonths" type="number" min="1" max="120" step="1" defaultValue={editingProperty?.rentPeriodMonths ?? 2} required/><small>Enter how many months each advertised rent payment covers.</small></label>}<label>Inspection date<input name="inspectionDate" type="date" defaultValue={editingProperty?.inspectionDate ?? today()} required/></label><label>General property notes (optional)<textarea name="notes" rows={3} defaultValue={editingProperty?.notes ?? ''} maxLength={2000} placeholder="Anything you want to remember about this property"/></label></div><div className="modal-actions"><button type="button" className="button-secondary" onClick={() => { setShowCreate(false); setEditingProperty(null); }}>Cancel</button><button type="submit" className="button-primary">{editingProperty ? 'Save changes' : 'Create property'} <ArrowRight size={16}/></button></div></form></section></div>}
    <Dock view={view} items={[
      { id: 'overview', label: 'Overview', icon: <Home size={20}/>, onClick: () => navigate('overview') },
      { id: 'properties', label: 'Places', icon: <Building2 size={20}/>, count: properties.length, onClick: () => navigate('properties') },
      { id: 'inspection', label: 'Inspect', icon: <ClipboardCheck size={20}/>, onClick: () => active ? navigate('inspection') : setShowCreate(true) },
      { id: 'costs', label: 'Costs', icon: <Wallet size={20}/>, onClick: () => active ? navigate('costs') : setShowCreate(true) },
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

function PlaceCard({p,i,onOpen,onEdit,onDelete}:{p:PropertyRecord;i:number;onOpen:(p:PropertyRecord)=>void;onEdit?:(p:PropertyRecord)=>void;onDelete?:(p:PropertyRecord)=>void}) {
  return <article className="place-card">
    <div className="place-card-art"><span className="property-type-pill">{p.propertyType}</span><span className="property-card-number">{String(i+1).padStart(2,'0')}</span><HouseTile variant={i}/></div>
    <div className="place-card-body">
      <div className="property-card-title"><h3>{p.name}</h3>{(onEdit||onDelete)&&<div className="property-card-actions">{onEdit&&<button className="icon-button tiny" onClick={()=>onEdit(p)} aria-label={'Edit '+p.name} title="Edit property"><Pencil size={15}/></button>}{onDelete&&<button className="icon-button tiny danger" onClick={()=>onDelete(p)} aria-label={'Delete '+p.name}><Trash2 size={15}/></button>}</div>}</div>
      <p className="address-line"><MapPin size={15}/>{p.address}</p>
      <div className="property-card-meta"><span><Building2 size={15}/>{p.bedrooms===0?'Studio':p.bedrooms+' bed'}</span><span><CalendarDays size={15}/>{shortDate(p.inspectionDate)}</span></div>
      <div className="property-dossier-meta"><span className={'dossier-status status-'+(p.decisionStatus ?? 'considering')}>{decisionLabel[p.decisionStatus ?? 'considering']}</span>{p.listingSource&&<span>Source: {p.listingSource}</span>}{p.contactName&&<span>Contact: {p.contactName}</span>}</div>
      <div className="property-card-price"><div><strong>{money(p.rentAmount)}</strong><span>{rentPeriodLabel(p.rentDuration,p.rentPeriodMonths)}</span></div><button onClick={()=>onOpen(p)} aria-label={'Open '+p.name}><ArrowRight size={20}/></button></div>
    </div>
  </article>;
}

function PageHeading({ eyebrow, title, description, action }: {eyebrow:string;title:ReactNode;description:ReactNode;action?:ReactNode}) { return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>; }

function Overview({properties,active,answered,concerns,progress,total,onCreate,onNavigate,onOpen}:{properties:PropertyRecord[];active:PropertyRecord|null;answered:number;concerns:number;progress:number;total:number;onCreate:()=>void;onNavigate:(v:View)=>void;onOpen:(p:PropertyRecord)=>void}) {
  const recent = [...properties].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,8);
  const openOrCreate = (target: View) => active ? onNavigate(target) : onCreate();
  const pad = (n: number) => String(n).padStart(2,'0');
  const steps = [
    { n:'01', icon:<House size={18}/>, title:'Add a place', text:'Start with the address, the rent and the day you viewed it.', stat: properties.length ? pad(properties.length) + (properties.length===1?' place saved':' places saved') : 'Nothing saved yet', go: onCreate },
    { n:'02', icon:<ClipboardCheck size={18}/>, title:'Look closely', text:'Walk through the checks, flag concerns and keep your photos.', stat: active ? answered + ' of ' + total + ' checks' : 'Choose a place first', go: () => openOrCreate('inspection') },
    { n:'03', icon:<Wallet size={18}/>, title:'Count the cost', text:'Rent is one line. Add deposits, fees and recurring charges.', stat: active ? 'Open the breakdown' : 'Choose a place first', go: () => openOrCreate('costs') },
    { n:'04', icon:<SlidersHorizontal size={18}/>, title:'Compare calmly', text:'Set your options side by side with your budget in view.', stat: properties.length >= 2 ? properties.length + ' ready to compare' : 'Needs two places', go: () => properties.length >= 2 ? onNavigate('compare') : onCreate() },
  ];
  return <>
    <section className="ov-hero">
      <div className="ov-hero-copy">
        <span className="eyebrow">Your renting space</span>
        <h1><Words text="Find a place." /> <em><Words text="Know what you’re getting." start={3} /></em></h1>
        <p>A calmer way to inspect a rental, get clear on the real cost, and keep your questions in one place.</p>
        <div className="ov-actions">
          <button className="pill-button" onClick={onCreate}>Add a property <span className="pill-arrow"><ArrowRight size={16}/></span></button>
          {properties.length ? <button className="button-secondary" onClick={() => onNavigate('properties')}>See your places</button> : <a className="button-secondary" href="/inspection-checklist">Preview the checklist</a>}
        </div>
        <div className="ov-status" aria-label="Workspace summary">
          <span><b>{pad(properties.length)}</b> {properties.length===1?'place':'places'}</span>
          {active && <span><b>{answered}/{total}</b> checks</span>}
        </div>
      </div>
      <div className="ov-visual"><FloorPlan/></div>
    </section>

    <section className="ov-section">
      <div className="ov-section-head"><div><span className="eyebrow">How your space works</span><h2>Four calm steps from <em>viewing</em> to decision.</h2></div></div>
      <ol className="step-list">{steps.map(step=><li key={step.title}><button className="step-row" onClick={step.go}><span className="step-index">{step.n}</span><h3>{step.title}</h3><p>{step.text}</p><span className="step-stat">{step.stat}</span><ArrowRight className="step-arrow" size={18} aria-hidden="true"/></button></li>)}</ol>
    </section>

    <section className="shortlist">
      <div className="shortlist-head"><div><span className="eyebrow">Your shortlist</span><h2>{properties.length ? <>Places in the <em>mix.</em></> : <>Your first place <em>starts here.</em></>}</h2></div>{properties.length>0&&<button className="text-link" onClick={() => onNavigate('properties')}>All places <ArrowRight size={16}/></button>}</div>
      {properties.length ? <div className="shortlist-rail">{recent.map((p,i)=><PlaceCard key={p.id} p={p} i={i} onOpen={onOpen}/>)}</div> : <div className="empty-shortlist"><HouseTile variant={0}/><h3>No places yet.</h3><p>Start with the place you’re viewing next. Add what you know, then fill in the rest during the inspection.</p><button className="pill-button" onClick={onCreate}>Add your first property <span className="pill-arrow"><ArrowRight size={16}/></span></button></div>}
    </section>

    <section className="story">
      <div className="story-copy">
        <span className="eyebrow">Inspection checklist</span>
        <h2>Inspect with <em>intention.</em></h2>
        <p className="story-lede">A guided set of checks for the building, the utilities, the surroundings and the paperwork behind the deal.</p>
        <ul className="story-points"><li><CheckCircle2 size={20}/>Inside the property: structure, water, power, ventilation</li><li><Banknote size={20}/>Money and paperwork: fees, tenancy terms, receipts</li><li><CircleHelp size={20}/>Questions to follow up, kept with the property</li></ul>
        <button className="pill-button" onClick={() => active ? onNavigate('inspection') : onCreate()}>{active ? 'Continue inspection' : 'Start with a property'} <span className="pill-arrow"><ArrowRight size={16}/></span></button>
        <p className="small-disclaimer">Unchecked means unknown, not approved. Record what you can verify.</p>
      </div>
      <div className="story-stack"><div className="story-card">
        <div className="ring-row"><div className="ring" style={{'--p':progress} as CSSProperties} role="img" aria-label={progress+' percent of checks answered'}><span>{progress}%</span></div><div><h3>Inspection progress</h3><p>{answered} of {total} checks answered{active ? ' for ' + active.name : ''}.</p></div></div>
        <div className="story-stats"><div><strong>{pad(properties.length)}</strong><span>places tracked</span></div><div><strong>{pad(answered)}</strong><span>checks answered</span></div><div><strong>{pad(concerns)}</strong><span>concerns to look at again</span></div></div>
      </div></div>
    </section>

    <div className="bottom-note"><div className="note-icon"><ShieldCheck size={20}/></div><p><b>A note on peace of mind.</b> Good Ground helps you organise observations and questions. It cannot verify a landlord, guarantee a building’s safety, or replace professional advice.</p><button onClick={() => onNavigate('settings')}>How your data works <ArrowRight size={15}/></button></div>
  </>;
}

function PropertiesView({properties,search,setSearch,onCreate,onEdit,onOpen,onDelete}:{properties:PropertyRecord[];search:string;setSearch:(s:string)=>void;onCreate:()=>void;onEdit:(p:PropertyRecord)=>void;onOpen:(p:PropertyRecord)=>void;onDelete:(p:PropertyRecord)=>void}) {
 return <><PageHeading eyebrow="Your shortlist" title={<>Places on your <em>shortlist.</em></>} description="Keep every viewing, fee and follow-up tied to the right place."/><div className="toolbar"><div className="search-field"><Search size={19}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by property or area…" aria-label="Search properties"/></div><span className="results-count">{properties.length} {properties.length===1?'place':'places'}</span></div>{properties.length ? <div className="property-grid">{properties.map((p,i)=><PlaceCard key={p.id} p={p} i={i} onOpen={onOpen} onEdit={onEdit} onDelete={onDelete}/>)}</div>:<div className="empty-state"><div className="empty-illustration"><House size={32}/></div><h3>{search?'No matching properties':'Your shortlist is empty'}</h3><p>{search?'Try another property name or neighbourhood.':'Add the first property you want to inspect. You can track costs, checks, and questions for each one.'}</p>{search?<button className="button-secondary" onClick={()=>setSearch('')}>Clear search</button>:<button className="button-primary" onClick={onCreate}><Plus size={18}/> Add property</button>}</div>}</>;
}

function InspectionView({active,answers,onCreate,onEdit,onAnswer,onSaveChecklist,onBack,onDelete}:{active:PropertyRecord|null;answers:InspectionAnswer[];onCreate:()=>void;onEdit:(p:PropertyRecord)=>void;onAnswer:(id:string,s:CheckStatus)=>void;onSaveChecklist:(checks:PersonalisedCheck[])=>Promise<void>;onBack:()=>void;onDelete:()=>void}) {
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
 async function addFollowUpQuestion(question:string) { const note:InspectionNote={id:newId(),propertyId,question,answer:'',resolved:false,createdAt:new Date().toISOString()}; setFollowUpError(''); try { await saveNote(note); setNotesRefreshKey(value=>value+1); setFollowUpNotice('Question added to your follow-up list.'); window.setTimeout(()=>setFollowUpNotice(''),3000); } catch { setFollowUpError('This question could not be added to your follow-up list.'); } }
 return <><button className="back-link" onClick={onBack}><ArrowLeft size={15}/> All properties</button><PageHeading eyebrow="Property inspection" title={active.name} description={<><MapPin size={14}/> {active.address} <span className="inline-dot">·</span> Viewing date {shortDate(active.inspectionDate)}{active.decisionStatus&&<><span className="inline-dot">·</span>{({considering:'Considering',viewed:'Viewed',shortlisted:'Shortlisted',ruled_out:'Ruled out',secured:'Secured'} as const)[active.decisionStatus]}</>}</>} action={<div className="inspection-actions"><button className="button-secondary" onClick={()=>onEdit(active)}><FileText size={15}/> Edit details</button><button className="button-secondary" onClick={()=>window.print()}><FileText size={15}/> Print report</button><button className="button-secondary" onClick={onDelete}><Trash2 size={15}/> Delete</button></div>}/><div className="summary-blocks"><div className="summary-block tone-sky"><span className="eyebrow">Checklist progress</span><strong>{answered}<small> / {allChecks.length}</small></strong><div className="progress-track"><span style={{width:(allChecks.length ? answered/allChecks.length*100 : 0)+'%'}}/></div><p>{answered===0?'Start with the first section.':answered+' checks answered so far.'}</p></div><div className="summary-block tone-peach"><span className="eyebrow">Items to follow up</span><strong className="concern-number">{String(concerns).padStart(2,'0')}</strong><p>Concerns you marked for a closer look.</p></div><div className="summary-block tone-butter"><span className="eyebrow">Rent as advertised</span><strong className="rent-amount">{money(active.rentAmount)}</strong><p>{rentPeriodLabel(active.rentDuration,active.rentPeriodMonths)}. Other charges may apply.</p></div></div><div className="section-head checklist-section-head"><div><span className="eyebrow">Guided walkthrough</span><h2>Look closely. Record honestly.</h2><p>Choose the response that reflects what you actually checked.</p></div><span className="checklist-count">{answered} / {allChecks.length} completed</span></div>{followUpNotice&&<p className="tailored-feedback" role="status">{followUpNotice}</p>}{followUpError&&<div className="alert-error" role="alert">{followUpError}</div>}<PersonalisedChecklistBuilder property={active} checks={active.personalisedChecklist ?? []} answers={answers} onSave={onSaveChecklist} onAnswer={onAnswer} onAddQuestion={addFollowUpQuestion}/><div className="checklist-sections">{CHECKLIST.map((section,idx)=>{const done=section.items.filter(item=>answerFor(item.id)&&answerFor(item.id)?.status!=='not_checked').length;const isOpen=expanded.includes(section.section);return <section className="checklist-section" key={section.section}><button className="checklist-section-title" onClick={()=>setExpanded(old=>isOpen?old.filter(s=>s!==section.section):[...old,section.section])}><span className="section-number">{String(idx+1).padStart(2,'0')}</span><span className="section-title-copy"><b>{section.section}</b><small>{done} of {section.items.length} answered</small></span><span className="section-mini-progress"><i style={{width:(done/section.items.length*100)+'%'}}/></span><ChevronDown size={18} className={isOpen?'chevron-open':''}/></button>{isOpen&&<div className="checklist-items">{section.items.map(item=>{const response=answerFor(item.id)?.status??'not_checked';return <div className="check-item" key={item.id}><div className="check-item-copy"><b>{item.label}</b><p>{item.help}</p></div><div className="status-options">{(['okay','concern','not_checked','not_applicable'] as CheckStatus[]).map(status=><button key={status} className={'status-option status-'+status+(response===status?' status-selected':'')} onClick={()=>onAnswer(item.id,status)} aria-pressed={response===status} title={statusText[status]}>{status==='okay'?<Check size={14}/>:status==='concern'?<CircleHelp size={14}/>:status==='not_checked'?<Clock3 size={14}/>:<span className="na-mark">—</span>}<span>{status==='okay'?'Okay':status==='concern'?'Concern':status==='not_checked'?'Not checked':'N/A'}</span></button>)}</div></div>})}</div>}</section>})}</div><PrintReport active={active} answers={answers}/><NotesPanel propertyId={active.id} refreshKey={notesRefreshKey}/><PhotosPanel propertyId={active.id}/><EvidenceRegister propertyId={active.id}/><div className="bottom-note"><div className="note-icon"><ShieldCheck size={19}/></div><p><b>Keep the standard honest.</b> “Okay” means you observed no obvious issue during this viewing. It does not certify the condition of the property. If you could not check it, leave it as not checked.</p></div></>;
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
 const [loadError,setLoadError]=useState('');
 useEffect(()=>{let cancelled=false;Promise.all([getCosts(active.id),getNotes(active.id),getPhotos(active.id)]).then(([c,n,p])=>{if(!cancelled){setCosts(c);setNotes(n);setPhotos(p)}}).catch(()=>{if(!cancelled)setLoadError('Some report details could not be loaded. Reopen the report and try again.')});return()=>{cancelled=true}},[active.id]);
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
 <div className="print-section"><h2>Selected photo evidence ({photos.filter(photo=>photo.includeInReport!==false).length})</h2>{photos.some(photo=>photo.includeInReport!==false)?<div className="print-photo-grid">{photos.filter(photo=>photo.includeInReport!==false).map(photo=><PrintPhoto key={photo.id} photo={photo}/>)}</div>:<p>No photos selected for this report. Select evidence in the photos section before printing.</p>}</div>
 <p className="print-disclaimer">This record reflects observations entered by the renter. It is not a building inspection certificate, legal opinion, landlord identity verification, or guarantee of safety. “Looks okay” means no obvious concern was recorded at the time; it does not confirm hidden conditions. Items marked “Not checked” remain unknown. Amounts are based on information entered and should be confirmed with the property representative.</p><p className="print-generated">Generated by Good Ground on {new Date().toLocaleString('en-NG')}</p></section>;
}

function CostsView({active,onCreate,onSaveBudget}:{active:PropertyRecord|null;onCreate:()=>void;onSaveBudget:(budget?:number)=>Promise<void>}) {
 const [costs,setCosts] = useState<import('./types').PropertyCost[]>([]);
 const [adding,setAdding] = useState(false);
 const [costError,setCostError] = useState('');
 useEffect(() => { let cancelled=false; if(active) getCosts(active.id).then(items=>{if(!cancelled)setCosts(items)}).catch(()=>setCostError('Could not load saved costs.')); return ()=>{cancelled=true}; },[active]);
 const upfrontTotal = costs.filter(item=>item.kind==='upfront').reduce((sum,item)=>sum+item.amount,0); const recurringMonthlyTotal = costs.filter(item=>item.kind==='recurring').reduce((sum,item)=>sum+(item.frequency==='monthly'?item.amount:item.frequency==='yearly'?item.amount/12:0),0); const summary = summarizeCosts(active, costs); const rentMonthly = active ? rentMonthlyEquivalent(active.rentAmount, active.rentDuration, active.rentPeriodMonths) : 0; const moveInTotal = summary?.cashDueAtStart ?? 0; const monthlyEquivalent = rentMonthly+recurringMonthlyTotal;
 async function addCost(event:FormEvent<HTMLFormElement>) {
  event.preventDefault(); if(!active)return;
  const form=new FormData(event.currentTarget); const amount=Number(form.get('amount'));
  if(!Number.isFinite(amount)||amount<=0){setCostError('Enter a positive amount in naira.');return;}
  const label=String(form.get('label')||'').trim(); const kind=String(form.get('kind')) as 'upfront'|'recurring'; const frequency=String(form.get('frequency')) as 'once'|'monthly'|'yearly'; const refundable=form.get('refundable')==='on';
  if(!label || !Number.isFinite(amount) || amount<=0 || (kind==='recurring' && frequency==='once') || (refundable && kind!=='upfront')) { setCostError('Enter a payment name and positive amount. Recurring payments need a monthly or yearly frequency; refundable deposits must be upfront.'); return; }
  const item:import('./types').PropertyCost={id:newId(),propertyId:active.id,label,amount,kind,refundable,frequency,note:String(form.get('note')||'').trim()};
  try { await saveCost(item); setCosts(old=>[...old,item]); setAdding(false); }
  catch { setCostError('This cost could not be saved. Try again.'); }
 }
 async function remove(id:string) { try { await removeCost(id); setCosts(old=>old.filter(item=>item.id!==id)); } catch { setCostError('This cost could not be removed.'); } }
 return <><PageHeading eyebrow="Money, without surprises" title="Cost breakdown" description="Rent is one line in the budget. Get the full payment picture before committing." />{active?<><div className="costs-property-strip"><div className="property-thumb thumb-1"><House size={23}/></div><div><b>{active.name}</b><span><MapPin size={13}/>{active.address}</span></div><span className="selected-label">Selected property</span></div>{costError&&<div className="alert-error" role="alert">{costError}<button onClick={()=>setCostError('')}><X size={15}/></button></div>}<div className="costs-layout"><section className="panel cost-summary-panel"><span className="eyebrow">Currently recorded</span><h2>Know the cash you’ll need.</h2><p>Keep refundable deposits separate from non-refundable charges. A deposit still affects the amount you need upfront.</p><div className="cost-total"><span>Advertised rent</span><strong>{money(active.rentAmount)}</strong><small>{rentPeriodLabel(active.rentDuration,active.rentPeriodMonths)}. Confirm the payment schedule.</small></div><div className="cost-total"><span>Additional upfront payments</span><strong>{money(upfrontTotal)}</strong><small>Cash required in addition to rent</small></div><div className="cost-total"><span>Of which refundable deposits</span><strong>{money(summary?.refundableUpfront ?? 0)}</strong><small>Still payable upfront, but potentially refundable under the agreed terms</small></div><div className="cost-total"><span>Non-refundable upfront payments</span><strong>{money(summary?.nonRefundableUpfront ?? 0)}</strong><small>Fees and other upfront payments not marked refundable</small></div><div className="cost-total"><span>Recurring charges (monthly equivalent)</span><strong>{money(recurringMonthlyTotal)}</strong><small>Annual recurring charges are divided by 12</small></div><div className="cost-total cost-total-highlight"><span>Estimated cash due at the start</span><strong>{money(moveInTotal)}</strong><small>Advertised rent plus recorded upfront payments; confirm the actual due date</small></div><div className="cost-total"><span>Rent + recurring charges (monthly equivalent)</span><strong>{money(monthlyEquivalent)}</strong><small>Budget comparison only; not necessarily the amount due monthly</small></div><AffordabilityCard monthlyCost={monthlyEquivalent} monthlyBudget={active.monthlyBudget} onSave={onSaveBudget}/><div className="cost-tip"><Banknote size={19}/><span><b>Ask for a written breakdown.</b> Agency, legal, caution, service, utility, and other fees vary. Confirm which are refundable and who receives each payment.</span></div></section><section className="panel cost-list-panel"><div className="panel-head"><div><span className="eyebrow">Payments to clarify</span><h2>Fees and deposits</h2></div><button className="icon-button subtle" onClick={()=>setAdding(!adding)} aria-label="Add a cost"><Plus size={18}/></button></div>{adding&&<form className="cost-entry-form" onSubmit={addCost}><label>Payment name<input name="label" required placeholder="e.g. Caution deposit" maxLength={90}/></label><label>Amount in naira<input name="amount" type="number" min="0" step="1" required placeholder="e.g. 150000"/></label><div className="form-row"><label>Payment type<select name="kind" defaultValue="upfront"><option value="upfront">Upfront / one-off</option><option value="recurring">Recurring</option></select></label><label>Frequency<select name="frequency" defaultValue="once"><option value="once">One time</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label></div><label className="check-label"><input type="checkbox" name="refundable"/> Refundable deposit</label><label>Notes (optional)<input name="note" placeholder="Who receives it? What was agreed?"/></label><div className="modal-actions"><button type="button" className="button-secondary" onClick={()=>setAdding(false)}>Cancel</button><button type="submit" className="button-primary">Save payment</button></div></form>}{costs.length===0&&!adding?<div className="cost-list-empty"><div className="empty-illustration"><Wallet size={26}/></div><h3>No additional fees recorded.</h3><p>Ask for a complete fee breakdown and record each amount, including deposits and recurring charges.</p><button className="button-secondary" onClick={()=>setAdding(true)}><Plus size={15}/> Add a payment</button></div>:<div className="cost-items-list">{costs.map(item=><div className="cost-item-row" key={item.id}><div className="cost-item-icon">{item.refundable?<ArrowDownRight size={17}/>:<Banknote size={17}/>}</div><div className="cost-item-copy"><b>{item.label}</b><span>{item.kind==='upfront'?'Upfront':'Recurring'} · {item.frequency==='once'?'one time':item.frequency}</span>{item.note&&<small>{item.note}</small>}<div className="cost-badges">{item.refundable&&<span>Refundable deposit</span>}</div></div><div className="cost-item-price"><b>{money(item.amount)}</b><button className="icon-button tiny danger" onClick={()=>remove(item.id)} aria-label={'Remove '+item.label}><Trash2 size={14}/></button></div></div>)}</div>}</section></div></>:<div className="empty-state"><div className="empty-illustration"><Wallet size={30}/></div><h3>Choose a property first</h3><p>Cost breakdowns are kept separately for each place you’re considering.</p><button className="button-primary" onClick={onCreate}><Plus size={17}/> Add property</button></div>}</>;
}

function CompareView({properties,onOpen,onCreate}:{properties:PropertyRecord[];onOpen:(p:PropertyRecord)=>void;onCreate:()=>void}) {
 const [details,setDetails]=useState<Record<string,{answers:InspectionAnswer[];costs:PropertyCost[];notes:InspectionNote[]}>>({});
 const [loadError,setLoadError]=useState('');
 useEffect(()=>{let cancelled=false;Promise.all(properties.map(async p=>({id:p.id,answers:await getAnswers(p.id),costs:await getCosts(p.id),notes:await getNotes(p.id)}))).then(items=>{if(!cancelled)setDetails(Object.fromEntries(items.map(item=>[item.id,{answers:item.answers,costs:item.costs,notes:item.notes}])))}).catch(()=>{if(!cancelled)setLoadError('Some saved inspection details could not be loaded. Refresh and try again.');});return()=>{cancelled=true}},[properties]);
 const totalChecks=CHECKLIST.flatMap(section=>section.items).length;
 return <><PageHeading eyebrow="A clearer side-by-side" title="Compare your options" description="Compare upfront cash, ongoing costs, what you observed, and what still needs an answer." />{loadError&&<div className="alert-error" role="alert">{loadError}</div>}{properties.length<2?<div className="empty-state"><div className="empty-illustration"><SlidersHorizontal size={30}/></div><h3>Two properties make a comparison.</h3><p>Add at least two places to compare rent, cash needed, inspection concerns, and open questions side by side.</p><button className="button-primary" onClick={onCreate}><Plus size={17}/> Add property</button></div>:<div className="compare-table-wrap"><table className="compare-table"><thead><tr><th>Detail</th>{properties.map(p=><th key={p.id}><button className="compare-property-name" onClick={()=>onOpen(p)}>{p.name}<ArrowUpRightFallback/></button><small>{p.address}</small></th>)}</tr></thead><tbody>
 <tr><th>Advertised rent</th>{properties.map(p=><td key={p.id}><strong>{money(p.rentAmount)}</strong><small>{rentPeriodLabel(p.rentDuration,p.rentPeriodMonths)}</small></td>)}</tr>
 <tr><th>Monthly rent equivalent</th>{properties.map(p=><td key={p.id}><strong>{money(rentMonthlyEquivalent(p.rentAmount,p.rentDuration,p.rentPeriodMonths))}</strong><small>Normalised for comparison</small></td>)}</tr>
 <tr><th>Property type / bedrooms</th>{properties.map(p=><td key={p.id}>{p.propertyType} · {p.bedrooms===0?'Studio':p.bedrooms+' bed'}</td>)}</tr>
 <tr><th>Viewing date</th>{properties.map(p=><td key={p.id}>{shortDate(p.inspectionDate)}</td>)}</tr>
 <tr><th>Decision status</th>{properties.map(p=><td key={p.id}>{({considering:'Considering',viewed:'Viewed',shortlisted:'Shortlisted',ruled_out:'Ruled out',secured:'Secured'} as const)[p.decisionStatus ?? 'considering']}</td>)}</tr>
 <tr><th>Listing source</th>{properties.map(p=><td key={p.id}>{p.listingSource || 'Not recorded'}{p.listingUrl&&<small><a href={p.listingUrl} target="_blank" rel="noreferrer">Open original listing</a></small>}</td>)}</tr>
 <tr><th>Agent / contact</th>{properties.map(p=><td key={p.id}>{p.contactName || 'Not recorded'}{p.contactPhone&&<small>{p.contactPhone}</small>}</td>)}</tr>
 <tr><th>Rent payable now</th>{properties.map(p=>{const summary=summarizeCosts(p,details[p.id]?.costs??[]);return <td key={p.id}><strong>{money(summary?.rentDueNow??p.rentAmount)}</strong><small>Advertised rental period</small></td>})}</tr>
 <tr><th>Other upfront cash</th>{properties.map(p=>{const summary=summarizeCosts(p,details[p.id]?.costs??[]);return <td key={p.id}><strong>{money(summary?.upfrontTotal??0)}</strong><small>Includes refundable deposits</small></td>})}</tr>
 <tr><th>Estimated cash due at start</th>{properties.map(p=>{const summary=summarizeCosts(p,details[p.id]?.costs??[]);return <td key={p.id}><strong>{money(summary?.cashDueAtStart??p.rentAmount)}</strong><small>Rent + recorded upfront costs</small></td>})}</tr>
 <tr><th>Recurring monthly costs</th>{properties.map(p=>{const summary=summarizeCosts(p,details[p.id]?.costs??[]);return <td key={p.id}><strong>{money(summary?.recurringMonthly??0)}</strong><small>Recurring charges only</small></td>})}</tr>
 <tr><th>Monthly equivalent incl. rent</th>{properties.map(p=>{const summary=summarizeCosts(p,details[p.id]?.costs??[]);return <td key={p.id}><strong>{money((summary?.rentMonthly??rentMonthlyEquivalent(p.rentAmount,p.rentDuration,p.rentPeriodMonths))+(summary?.recurringMonthly??0))}</strong><small>Budget comparison</small></td>})}</tr>
 <tr><th>Budget fit</th>{properties.map(p=>{const summary=summarizeCosts(p,details[p.id]?.costs??[]);const monthlyCost=summary?.monthlyEquivalentTotal??rentMonthlyEquivalent(p.rentAmount,p.rentDuration,p.rentPeriodMonths);const assessment=assessAffordability(monthlyCost,p.monthlyBudget);return <td key={p.id}>{assessment?<><strong className={assessment.status==='over_budget'?'compare-concern':'compare-within'}>{assessment.status==='over_budget'?'Over budget':'Within budget'}</strong><small>{assessment.status==='over_budget'?money(Math.abs(assessment.remaining))+' above budget':money(assessment.remaining)+' remaining'}</small></>:<small>Set a budget in cost breakdown</small>}</td>})}</tr>
 <tr><th>Inspection concerns</th>{properties.map(p=>{const a=details[p.id]?.answers??[];return <td key={p.id}><strong className="compare-concern">{a.filter(x=>x.status==='concern').length} flagged</strong><small>{Math.max(0,totalChecks+(p.personalisedChecklist?.length??0)-a.filter(x=>x.status!=='not_checked').length)} unchecked</small></td>})}</tr>
 <tr><th>Questions still open</th>{properties.map(p=>{const notes=details[p.id]?.notes??[];return <td key={p.id}><strong>{notes.filter(n=>!n.resolved).length}</strong><small>{notes.filter(n=>!n.answer.trim()).length} without an answer</small></td>})}</tr>
 <tr><th>Unresolved repair promises</th>{properties.map(p=>{const notes=details[p.id]?.notes??[];const repairs=notes.filter(n=>/repair|fix|replace|maintenance|leak|plumb|electric|paint|work/i.test(n.question+' '+n.answer)&&!n.resolved);return <td key={p.id}><strong>{repairs.length}</strong><small>Based on unresolved follow-up notes</small></td>})}</tr>
 <tr><th>Viewing record</th>{properties.map(p=><td key={p.id}><button className="table-action" onClick={()=>onOpen(p)}>Open inspection <ArrowRight size={14}/></button></td>)}</tr>
 </tbody></table><p className="small-disclaimer">Comparison uses only information you recorded. A blank or unchecked item is unknown, not a clean bill of health. Repair promises are inferred from follow-up wording; keep agreements explicit and in writing.</p></div>}</>;
}
function ArrowUpRightFallback() { return <ArrowRight size={14}/>; }

function SettingsView({onExport,onImport,onDeleteAll,count}:{onExport:()=>void;onImport:(file:File)=>void;onDeleteAll:()=>void;count:number}) {
 return <><PageHeading eyebrow="Privacy and practicalities" title="Your data, your call." description="Keep a local copy, download a backup, and stay in control of your records."/><div className="settings-grid"><section className="panel settings-panel"><span className="settings-icon"><ShieldCheck size={22}/></span><h2>Stored on this device</h2><p>Your property details, checklist answers, costs, notes, photos, and evidence records are saved in this browser. You can keep using the app without creating an account.</p><ul><li>Your records will not automatically appear on another device.</li><li>Clearing browser data may remove your local records.</li><li>Anyone who can use this browser on this device may be able to see them.</li></ul><div className="backup-actions"><button className="button-primary" onClick={onExport}><FileText size={16}/> Download a backup</button><label className="button-secondary import-backup">Restore from a backup<input type="file" accept="application/json,.json" onChange={e=>{const file=e.currentTarget.files?.[0];if(file)onImport(file);e.currentTarget.value='';}}/></label></div><span className="settings-count">{count} {count===1?'property':'properties'} currently saved in this browser</span><div className="danger-zone"><h3>Delete all local data</h3><p>Erase all saved properties, inspection responses, costs, notes, photos, and attached evidence from this browser. This does not delete files you have exported.</p><button className="button-secondary danger-action" onClick={onDeleteAll}>Delete all local data</button></div></section><section className="panel settings-panel"><span className="settings-icon"><ClipboardCheck size={22}/></span><h2>What this tool can’t verify</h2><p>Good Ground is a decision-support tool, not an inspection certificate, legal service, or landlord verification service.</p><ul><li>It cannot guarantee structural safety or detect hidden defects.</li><li>It cannot confirm a person’s authority to rent a property.</li><li>It cannot replace professional building, legal, or financial advice.</li></ul></section></div><div className="bottom-note"><div className="note-icon"><CircleHelp size={19}/></div><p><b>Keep control of your copies.</b> Exported backup files can contain addresses, personal notes, costs, and photo evidence. Store them privately and delete copies you no longer need.</p></div></>;
}


export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  useEffect(() => {
    const metadata: Record<string, { title: string; description: string }> = {
      '/': { title: 'Good Ground | Make a better move', description: 'Assess rental properties in Nigeria, record observations and questions, understand upfront costs, compare monthly housing costs with your budget, and weigh your options.' },
      '/app': { title: 'Your housing workspace | Good Ground', description: 'Organise property details, inspection checks, costs, questions, photo evidence, and monthly housing budget comparisons.' },
      '/inspection-checklist': { title: 'Rental inspection checklist for Nigeria | Good Ground', description: 'Use this practical rental viewing checklist to review building condition, water, electricity, surroundings, security, and tenancy paperwork.' },
      '/contact': { title: 'Contact Good Ground', description: 'Get in touch with Good Ground about product questions, feedback, or the rental inspection checklist.' },
      '/privacy': { title: 'Privacy policy | Good Ground', description: 'Understand how Good Ground handles locally stored property details, inspection notes, photos, and exported backups.' },
      '/terms': { title: 'Terms of use | Good Ground', description: 'Read the terms, intended use, and limitations of the Good Ground rental decision-support tool.' },
    };
    const current = metadata[path] ?? (path.startsWith('/app/') ? metadata['/app'] : metadata['/']);
    const isWorkspace = path === '/app' || path.startsWith('/app/');
    const canonicalUrl = window.location.origin + path;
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
