// Fetches Terrain Tiles and samples the North Shore grid to dem.json.
// Usage: node tools/sonder-dem-fetch.mjs, then node tools/sonder-dem.mjs dem.json
import fs from 'fs'; import zlib from 'zlib';
// Fetches Terrain Tiles and samples the North Shore grid to dem.json.
// Usage: node tools/sonder-dem-fetch.mjs, then node tools/sonder-dem.mjs dem.json
const Z=11, LAT0=49.27, LAT1=49.52, LON0=-123.32, LON1=-122.82, DLAT=0.003, DLON=0.0045;
// Fetches Terrain Tiles and samples the North Shore grid to dem.json.
// Usage: node tools/sonder-dem-fetch.mjs, then node tools/sonder-dem.mjs dem.json
const N=2**Z, tx=lon=>(lon+180)/360*N, ty=lat=>{const r=lat*Math.PI/180;return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*N;};
function png(buf){let o=8,w,h,idat=[];while(o<buf.length){const len=buf.readUInt32BE(o),t=buf.toString('ascii',o+4,o+8),d=buf.subarray(o+8,o+8+len);
 if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);if(d[8]!==8||d[9]!==2||d[12])throw 'fmt '+d[9];} if(t==='IDAT')idat.push(d); o+=12+len;}
 const raw=zlib.inflateSync(Buffer.concat(idat)),bpp=3,st=w*bpp,out=Buffer.alloc(h*st);
 for(let y=0;y<h;y++){const f=raw[y*(st+1)],s=raw.subarray(y*(st+1)+1,(y+1)*(st+1));for(let x=0;x<st;x++){const a=x>=bpp?out[y*st+x-bpp]:0,b=y?out[(y-1)*st+x]:0,c=(x>=bpp&&y)?out[(y-1)*st+x-bpp]:0;let v=s[x];
  if(f===1)v+=a;else if(f===2)v+=b;else if(f===3)v+=(a+b)>>1;else if(f===4){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);v+=(pa<=pb&&pa<=pc)?a:pb<=pc?b:c;}out[y*st+x]=v&255;}}
 return {w,h,px:out};}
const cache={};
async function tile(x,y){const k=x+'/'+y;if(!cache[k]){const r=await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${Z}/${x}/${y}.png`);if(!r.ok)throw r.status;cache[k]=png(Buffer.from(await r.arrayBuffer()));}return cache[k];}
async function el(lat,lon){const fx=tx(lon),fy=ty(lat),x=Math.floor(fx),y=Math.floor(fy),t=await tile(x,y);const px=Math.min(255,Math.floor((fx-x)*256)),py=Math.min(255,Math.floor((fy-y)*256)),i=(py*256+px)*3;return t.px[i]*256+t.px[i+1]+t.px[i+2]/256-32768;}
const nz=Math.round((LAT1-LAT0)/DLAT)+1,nx=Math.round((LON1-LON0)/DLON)+1,e=[];
for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)e.push(Math.round(await el(LAT0+j*DLAT,LON0+i*DLON)));
fs.writeFileSync('dem.json',JSON.stringify({LAT0,LON0,DLAT,DLON,nx,nz,e}));
console.log(nx,nz,e.length,Math.max(...e),'tiles',Object.keys(cache).length);
console.log('grouse',await el(49.3808,-123.0814),'seymour',await el(49.3906,-122.9406),'westlion',await el(49.4575,-123.1875),'inlet',await el(49.300,-123.05));
