export function staticBuildOptions(env=process.env){
 const production=env.CF_PAGES_BRANCH==='main'&&!env.CATALOG_PREVIEW_FILE;
 return {base:production?(env.SEO_INDEX_ENABLED==='1'?'https://hicrewapps.com':''):(env.SITE_URL||''),options:{production,clientCatalog:!env.CATALOG_PREVIEW_FILE,metricsEnabled:production&&env.METRICS_ENABLED==='1',ga4Id:production?env.GA4_MEASUREMENT_ID:'',coupangSubId:production?env.COUPANG_REPORT_SUB_ID:undefined,coupangGuideLinks:production?env.COUPANG_GUIDE_LINKS_JSON:''}};
}
// Static category shell bypasses Functions; legacy category URLs only redirect.
export const staticRoutes={version:1,include:['/affiliate','/affiliate/*','/categories/*','/api/catalog','/api/catalog-data','/api/metrics','/api/private-report','/api/private-gsc','/api/private-draft','/admin','/admin/*'],exclude:['/categories/','/categories/index','/categories/index.html']};
export const clientModules=['catalog-client.mjs','render.mjs','attribution.mjs','climate-tools.mjs','product-benefits.mjs','product-image-assets.mjs','catalog-search.mjs','unit-price.mjs','product-compare.mjs','seo.mjs','catalog-model.mjs'];
export const staticHeaders='/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\nhttps://crew-affiliate.pages.dev/*\n  X-Robots-Tag: noindex\nhttps://:deployment.crew-affiliate.pages.dev/*\n  X-Robots-Tag: noindex\n/search/*\n  X-Robots-Tag: noindex, follow\n/compare/*\n  X-Robots-Tag: noindex, follow\n/deals/*\n  X-Robots-Tag: noindex, follow\n/categories/*\n  X-Robots-Tag: noindex, follow\n/guides/\n  X-Robots-Tag: noindex, follow\n';
