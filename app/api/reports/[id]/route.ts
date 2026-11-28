import {env} from 'cloudflare:workers';
import {eq,and,ne} from 'drizzle-orm';
import {getDb} from '../../../../db';
import {reports} from '../../../../db/schema';
import excludedReports from '../../../../lib/retracted-reports.json';
import {allowedOrigin,cors,preflight} from '../../../../lib/cors';

export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!allowedOrigin(req))return cors(req,Response.json({error:'Invalid request origin.'},{status:403}));
 const {id}=await params,token=req.headers.get('x-report-token')||'';
 const denied=()=>cors(req,Response.json({error:'This browser cannot access that report.'},{status:403,headers:{'Cache-Control':'no-store'}}));
 if(!/^[0-9a-f-]{36}$/.test(id)||!/^[0-9a-f]{64}$/.test(token))return denied();
 try{
  const receipt=await env.BUCKET?.get('report-edit/'+id);if(!receipt)return denied();
  const expected=await receipt.text(),actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),byte=>byte.toString(16).padStart(2,'0')).join('');
  let difference=0;for(let i=0;i<64;i++)difference|=expected.charCodeAt(i)^actual.charCodeAt(i);if(expected.length!==64||difference!==0)return denied();
  const [row]=await getDb().select({id:reports.id,station:reports.station,exitId:reports.exitId,design:reports.design,machine:reports.machine,color:reports.color,status:reports.status,observedAt:reports.observedAt,createdAt:reports.createdAt,removedAt:reports.removedAt,notes:reports.notes,source:reports.source,sourceUrl:reports.sourceUrl}).from(reports).where(eq(reports.id,id)).limit(1);
  if(!row||row.source!=='community')return denied();
  return cors(req,Response.json({report:{...row,status:excludedReports.includes(id)?'retracted':row.status,paymentMethod:row.color==='payment:credit_card'?'credit_card':row.color==='payment:coins'?'coins':row.color==='payment:both'?'both':null}},{headers:{'Cache-Control':'no-store'}}));
 }catch{return cors(req,Response.json({error:'Could not load your archived report.'},{status:503,headers:{'Cache-Control':'no-store'}}));}
}

export async function DELETE(req:Request,{params}:{params:Promise<{id:string}>}){
 if(!allowedOrigin(req))return Response.json({error:'Invalid request origin.'},{status:403});
 const {id}=await params;
 const token=req.headers.get('x-report-token')||'';
 if(!/^[0-9a-f-]{36}$/.test(id)||!/^[0-9a-f]{64}$/.test(token))return cors(req,Response.json({error:'This browser cannot remove that report.'},{status:403}));
 try{
  const receipt=await env.BUCKET?.get('report-edit/'+id);
  if(!receipt)return cors(req,Response.json({error:'This report cannot be removed from this browser.'},{status:403}));
  const expected=await receipt.text();
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),byte=>byte.toString(16).padStart(2,'0')).join('');
  let difference=0;for(let i=0;i<64;i++)difference|=expected.charCodeAt(i)^actual.charCodeAt(i);
  if(expected.length!==64||difference!==0)return cors(req,Response.json({error:'This browser cannot remove that report.'},{status:403}));
  const db=getDb();
  const [report]=await db.select({source:reports.source,status:reports.status}).from(reports).where(eq(reports.id,id)).limit(1);
  if(!report||report.source!=='community'||report.status==='retracted')return cors(req,Response.json({error:'Report not found.'},{status:404}));
  const changed=await db.update(reports).set({status:'retracted',removedAt:Date.now()}).where(and(eq(reports.id,id),ne(reports.status,'retracted'))).returning({id:reports.id});
  if(!changed.length)return cors(req,Response.json({error:'Report already removed.'},{status:404}));
  // Keep the hashed ownership receipt so removed reports remain readable in My reports.
  return cors(req,Response.json({ok:true},{headers:{'Cache-Control':'no-store'}}));
 }catch{return cors(req,Response.json({error:'Could not remove the report. Please try again.'},{status:503}));}
}

export const OPTIONS=preflight;
