import {catalogApi} from '../../../../src/catalog.mjs';
export const runtime='nodejs';

export async function GET(request) {
  const url=new URL(request.url);
  if (url.search.length>4096) return Response.json({error:'Query too long'},{status:400});
  try {
    const result=await catalogApi(url);
    if (!result) return Response.json({error:'Product or category not found'},{status:404});
    return Response.json(result,{headers:{'Cache-Control':result.local||result.fromSnapshot?'no-store':'private, max-age=120, stale-while-revalidate=900'}});
  } catch {
    return Response.json({error:'Catalog temporarily unavailable'},{status:503});
  }
}
