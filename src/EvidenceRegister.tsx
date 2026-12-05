import { useEffect, useState, type FormEvent, type ChangeEvent } from 'react';
import { FileText, Link as LinkIcon, StickyNote, Plus, Trash2, ExternalLink } from 'lucide-react';
import { getEvidence, removeEvidence, saveEvidence } from './db';
import type { DocumentTermCategory, EvidenceRecord } from './types';
import { extractDocumentTerms } from './document-intelligence';
import { extractPdfTerms } from './pdf-intelligence';

const makeId = () => crypto.randomUUID();
const dateLabel = (value: string) => new Date(value + 'T12:00:00').toLocaleDateString('en-NG', { day:'numeric', month:'short', year:'numeric' });
const allowedTypes = ['application/pdf','text/plain','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword'];
const categoryLabels: Record<DocumentTermCategory,string> = { rent:'Rent', deposit:'Deposit', fee:'Fees and charges', payment_date:'Payment timing', obligation:'Obligations', restriction:'Restrictions', notice:'Notice and termination', maintenance:'Repairs and maintenance' };

export default function EvidenceRegister({propertyId}:{propertyId:string}) {
 const [items,setItems]=useState<EvidenceRecord[]>([]);
 const [kind,setKind]=useState<EvidenceRecord['kind']>('document');
 const [name,setName]=useState('');
 const [description,setDescription]=useState('');
 const [source,setSource]=useState('');
 const [url,setUrl]=useState('');
 const [capturedAt,setCapturedAt]=useState(new Date().toISOString().slice(0,10));
 const [file,setFile]=useState<File|null>(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [analysingId,setAnalysingId]=useState<string|null>(null);
 const [analysisProgress,setAnalysisProgress]=useState<string|null>(null);
 useEffect(()=>{let cancelled=false;getEvidence(propertyId).then(records=>{if(!cancelled)setItems(records.sort((a,b)=>b.capturedAt.localeCompare(a.capturedAt)))}).catch(()=>setError('Could not load the evidence register.'));return()=>{cancelled=true}},[propertyId]);
 async function add(event:FormEvent<HTMLFormElement>){event.preventDefault();setError('');const label=name.trim();if(!label){setError('Give this evidence item a name.');return}if(kind==='link'&&!/^https?:\/\//i.test(url.trim())){setError('Enter a complete link beginning with https:// or http://.');return}if(kind==='document'&&!file){setError('Choose a document to attach.');return}if(file&&(file.size>10*1024*1024||(!allowedTypes.includes(file.type)&&!file.type.startsWith('image/')))){setError('Use a PDF, Word document, text file, or image under 10 MB.');return}
 setBusy(true);try{const attachment=kind==='document'?file:null;const record:EvidenceRecord={id:makeId(),propertyId,kind,name:label,description:description.trim(),source:source.trim(),capturedAt, ...(kind==='link'?{url:url.trim()}:{}),...(attachment?{mimeType:attachment.type,blob:attachment}: {})};await saveEvidence(record);setItems(old=>[record,...old]);setName('');setDescription('');setSource('');setUrl('');setFile(null);setKind('document')}catch{setError('This evidence item could not be saved. Check available browser storage.')}finally{setBusy(false)}}
 async function analyse(item:EvidenceRecord) {
  if (!item.blob || !['text/plain','application/pdf'].includes(item.mimeType ?? '')) return;
  setError('');
  setAnalysingId(item.id);
  setAnalysisProgress('Preparing document…');
  try {
   const extraction = item.mimeType === 'application/pdf'
    ? await extractPdfTerms(item.blob, undefined, setAnalysisProgress)
    : extractDocumentTerms(await item.blob.text());
   const updated = { ...item, extraction };
   await saveEvidence(updated);
   setItems(old=>old.map(entry=>entry.id===item.id?updated:entry));
  } catch (caught) { const detail = caught instanceof Error ? caught.message : ''; setError(item.mimeType === 'application/pdf' ? (detail.includes('Failed to fetch') || detail.includes('dynamically imported') ? 'The OCR engine could not load. Check your internet connection and try again. Your PDF remains saved.' : 'This PDF could not be read. It may be damaged, encrypted, or use an unsupported PDF feature.') : 'This text document could not be read. Check that it is a valid UTF-8 text file.'); }
  finally { setAnalysingId(null); setAnalysisProgress(null); }
 }
 async function remove(id:string){try{await removeEvidence(id);setItems(old=>old.filter(item=>item.id!==id))}catch{setError('This evidence item could not be removed.')}}
 return <section className="panel evidence-register"><div className="panel-head"><div><span className="eyebrow">PROPERTY RECORD</span><h2>Evidence register</h2></div><span className="round-icon"><FileText size={19}/></span></div><p className="panel-intro">Keep documents, original links, and written records with the property. Record where each item came from and when you received or captured it.</p>{error&&<div className="alert-error" role="alert">{error}</div>}
 <form className="evidence-register-form" onSubmit={add}><div className="evidence-kind-switch" role="group" aria-label="Evidence type"><button type="button" className={kind==='document'?'selected':''} onClick={()=>setKind('document')}><FileText size={15}/> Document</button><button type="button" className={kind==='link'?'selected':''} onClick={()=>setKind('link')}><LinkIcon size={15}/> Link</button><button type="button" className={kind==='note'?'selected':''} onClick={()=>setKind('note')}><StickyNote size={15}/> Written record</button></div>
 <label>Evidence name<input value={name} onChange={e=>setName(e.target.value)} placeholder={kind==='document'?'e.g. Draft tenancy agreement':kind==='link'?'e.g. Original property listing':'e.g. Agent confirmed repair date'} maxLength={120} required/></label>
 {kind==='document'?<label>Attach file<input type="file" accept=".pdf,.doc,.docx,.txt,image/*" onChange={(e:ChangeEvent<HTMLInputElement>)=>setFile(e.target.files?.[0]??null)}/><small>{file?file.name:'PDF, Word, text, or image. Maximum 10 MB. Term matching is available for .txt and searchable PDF files. Scanned PDF pages can be OCR-processed in English. The first OCR run downloads the engine and language data; the document itself stays in this browser.'}</small></label>:kind==='link'?<label>Original link<input type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://…" required/></label>:null}
 <label>What does it show or record?<textarea rows={2} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Summarise the relevant detail. Keep exact claims and uncertainties clear." maxLength={1000}/></label><div className="form-row"><label>Source / provided by<input value={source} onChange={e=>setSource(e.target.value)} placeholder="e.g. Agent, landlord, inspection" maxLength={160}/></label><label>Date received / captured<input type="date" value={capturedAt} onChange={e=>setCapturedAt(e.target.value)} required/></label></div><button className="button-primary" type="submit" disabled={busy}>{busy?'Saving…':<><Plus size={15}/> Add evidence</>}</button></form>
 {items.length>0?<div className="evidence-register-list">{items.map(item=><article className="evidence-register-item" key={item.id}><span className="evidence-register-icon">{item.kind==='link'?<LinkIcon size={17}/>:item.kind==='note'?<StickyNote size={17}/>:<FileText size={17}/>}</span><div className="evidence-register-copy"><b>{item.name}</b><small>{item.kind==='document'?'Document':item.kind==='link'?'External link':'Written record'} · {dateLabel(item.capturedAt)}</small>{item.description&&<p>{item.description}</p>}{item.source&&<small>Source: {item.source}</small>}{item.url&&<a href={item.url} target="_blank" rel="noreferrer">Open original link <ExternalLink size={12}/></a>}{item.blob&&<><small>{item.mimeType} · {item.blob.size.toLocaleString()} bytes · stored in this browser</small><button type="button" className="table-action" onClick={()=>{const href=URL.createObjectURL(item.blob!);const anchor=document.createElement('a');anchor.href=href;anchor.download=item.name;anchor.click();window.setTimeout(()=>URL.revokeObjectURL(href),1000)}}>Download attachment <ExternalLink size={12}/></button>{['text/plain','application/pdf'].includes(item.mimeType ?? '')&&<button type="button" className="table-action" disabled={analysingId===item.id} onClick={()=>analyse(item)}>{analysingId===item.id?(analysisProgress??'Reading document…'):item.extraction?'Refresh term matches':'Find possible terms'}</button>}</>}{item.extraction&&<div className="document-extraction"><b>Possible term matches</b><small>Keyword matches · extracted {dateLabel(item.extraction.extractedAt.slice(0,10))}</small>{item.extraction.ocrPages?.length ? <small>OCR used on {item.extraction.ocrPages.length} page{item.extraction.ocrPages.length===1?'':'s'} · English recognition</small> : null}{item.extraction.truncated&&<small className="extraction-warning">Extraction reached a limit: 20 OCR pages, 200 PDF pages, or 250,000 characters.</small>}{item.extraction.ocrPages?.length ? <p className="extraction-warning">OCR can misread names, numbers, dates, and amounts. Check every match against the original page.</p> : null}{item.extraction.noText?<p>No text could be extracted or recognised. The PDF may be blank, damaged, or contain low-quality scans.</p>:item.extraction.findings.length?item.extraction.findings.map(finding=><div className="document-finding" key={finding.id}><span>{categoryLabels[finding.category]}</span><blockquote>{finding.excerpt}</blockquote><small>{finding.sourceReference.kind === 'page' ? (finding.matchType === 'ocr_keyword_match' ? 'OCR match · page ' : 'PDF text · page ') + finding.sourceReference.page : 'Source: line ' + finding.sourceReference.startLine}</small></div>):<p>No matching terms were found in the text. This does not mean the document contains no relevant terms.</p>}</div>}</div><button className="icon-button tiny danger" onClick={()=>remove(item.id)} aria-label={'Remove '+item.name}><Trash2 size={14}/></button></article>)}</div>:<div className="evidence-register-empty">No supporting evidence recorded yet. Add the documents, links, and written details you receive as you assess this property.</div>}
 <p className="small-disclaimer">A saved document or link is not independently authenticated. Keep the original source and verify important details directly before relying on them.</p></section>;
}
