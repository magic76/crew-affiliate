import {publicCatalog} from '../../src/live-catalog.mjs';
export const onRequest=({request,env})=>publicCatalog(request,env);
