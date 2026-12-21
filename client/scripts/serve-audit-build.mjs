import { readFileSync } from "node:fs";
const distDir = process.argv[2];
const {config} = JSON.parse(readFileSync(distDir + "/required-server-files.json"));
process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify({...config,distDir,distDirRoot:distDir});
const {startServer} = await import("next/dist/server/lib/start-server.js");
await startServer({dir:process.cwd(),hostname:"127.0.0.1",port:Number(process.argv[3]),isDev:false,allowRetry:false});
