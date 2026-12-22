// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

// Signs the data item in `src/arweave.rt`'s test with other libraries, and
// prints the id and hash that test expects. RFC 6979 makes signatures
// repeatable, so any correct signer gives the same bytes.
import {createHash} from "node:crypto";
import {secp256k1} from "@noble/curves/secp256k1";
import {keccak_256} from "@noble/hashes/sha3";

const key="4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318";
const data=Buffer.from('{"hello":"trail"}');
const sha384=(...parts)=>createHash("sha384").update(Buffer.concat(parts.map(p=>Buffer.from(p)))).digest();
const deep=value=>Array.isArray(value)
  ? value.reduce((sum,item)=>sha384(sum,deep(item)),sha384("list"+value.length))
  : sha384(sha384("blob"+value.length),sha384(value));
const text=value=>[Buffer.from([value.length*2]),Buffer.from(value)];
const tags=Buffer.concat([Buffer.from([2]),...text("Content-Type"),...text("application/json"),Buffer.from([0])]);
const owner=Buffer.from(secp256k1.getPublicKey(key,false));
const hash=deep([Buffer.from("dataitem"),Buffer.from("1"),Buffer.from("3"),owner,Buffer.alloc(0),Buffer.alloc(0),tags,data]);
const signed=secp256k1.sign(keccak_256(Buffer.concat([Buffer.from("\x19Ethereum Signed Message:\n48"),hash])),key);
const signature=Buffer.concat([signed.toCompactRawBytes(),Buffer.from([27+signed.recovery])]);
const u64=n=>{ const out=Buffer.alloc(8); out.writeBigUInt64LE(BigInt(n)); return out; };
const item=Buffer.concat([Buffer.from([3,0]),signature,owner,Buffer.from([0,0]),u64(1),u64(tags.length),tags,data]);
console.log(createHash("sha256").update(signature).digest("base64url"));
console.log(createHash("sha256").update(item).digest("hex"));
