import {createHmac,createHash,randomBytes,scrypt as scryptCb,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {env} from "../../config/env.js";
const scrypt=promisify(scryptCb);
const secret=process.env.JWT_ACCESS_SECRET??(env.NODE_ENV==="production"?"": "local-only-dataatlas-secret-change-before-deploy");
export async function hashPassword(password:string){const salt=randomBytes(16).toString("hex");const key=await scrypt(password,salt,64) as Buffer;return salt+":"+key.toString("hex");}
export async function verifyPassword(password:string,stored:string){const [salt,hex]=stored.split(":");if(!salt||!hex)return false;const actual=await scrypt(password,salt,64) as Buffer;const expected=Buffer.from(hex,"hex");return actual.length===expected.length&&timingSafeEqual(actual,expected);}
const b64=(value:object)=>Buffer.from(JSON.stringify(value)).toString("base64url");
export function signAccessToken(userId:string){const input=b64({alg:"HS256",typ:"JWT"})+"."+b64({sub:userId,exp:Math.floor(Date.now()/1000)+900});return input+"."+createHmac("sha256",secret).update(input).digest("base64url");}
export function verifyAccessToken(token:string){const parts=token.split(".");if(parts.length!==3||!secret)return null;const input=parts[0]+"."+parts[1];const expected=createHmac("sha256",secret).update(input).digest();const actual=Buffer.from(parts[2]??"","base64url");if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return null;try{const p=JSON.parse(Buffer.from(parts[1]??"","base64url").toString()) as {sub?:string;exp?:number};return p.sub&&p.exp&&p.exp>Math.floor(Date.now()/1000)?{userId:p.sub}:null;}catch{return null;}}
export const newRefreshToken=()=>randomBytes(48).toString("base64url");
export const digestToken=(token:string)=>createHash("sha256").update(token).digest("hex");
export const refreshCookie="dataatlas_refresh";
export const refreshCookieOptions={httpOnly:true,secure:env.NODE_ENV==="production",sameSite:"lax" as const,path:"/api/auth",maxAge:30*86400000};
