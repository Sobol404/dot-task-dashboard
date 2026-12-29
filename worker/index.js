const PAGE = "__UI_HTML__";
const THEME_ASSETS = /*__THEME_ASSETS__*/ {};
/*__API_MODULE__*/
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="28" fill="#192c42"/><rect x="20" y="28" width="88" height="72" rx="16" fill="#30465c"/><rect x="34" y="41" width="26" height="25" rx="6" fill="#ffd18a"/><rect x="68" y="41" width="26" height="25" rx="6" fill="#91d9bd"/><rect x="34" y="74" width="60" height="12" rx="6" fill="#aab9cf"/></svg>';
const privateHeaders = {
  "cache-control": "no-store",
  "x-content-type-options":"nosniff",
  "referrer-policy":"same-origin"
};
export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if (path.startsWith("/theme-assets/")) {
      const key=path.slice("/theme-assets/".length);
      if(request.method!=="GET"&&request.method!=="HEAD")return new Response("Method not allowed",{status:405,headers:privateHeaders});
      if(!Object.hasOwn(THEME_ASSETS,key))return new Response("Not found",{status:404,headers:privateHeaders});
      const bytes=request.method==="HEAD"?null:Uint8Array.from(atob(THEME_ASSETS[key]),c=>c.charCodeAt(0));
      return new Response(bytes,{headers:{...privateHeaders,"cache-control":"private, max-age=86400","content-type":"image/webp"}});
    }
    if (path === "/mcp" || path.startsWith("/api/")) {
      try { return await handle(request, env, ctx); }
      catch(e) { console.error("request failed", e?.name || "Error"); return Response.json({error:"Internal error"}, {status:500,headers:privateHeaders}); }
    }
    if (path === "/manifest.webmanifest") return Response.json({name:"Дашборд задач",short_name:"Задачи",start_url:"/",scope:"/",display:"standalone",background_color:"#eee5d6",theme_color:"#1b2d25",icons:[{src:"/icon.svg",sizes:"any",type:"image/svg+xml",purpose:"any"}]}, {headers:privateHeaders});
    if (path === "/icon.svg" || path === "/favicon.ico") return new Response(ICON,{headers:{"content-type":"image/svg+xml",...privateHeaders}});
    if (path !== "/") return new Response("Not found",{status:404,headers:privateHeaders});
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Method not allowed",{status:405,headers:privateHeaders});
    return new Response(request.method==="HEAD"?null:PAGE,{headers:{"content-type":"text/html; charset=utf-8",...privateHeaders}});
  },
};
