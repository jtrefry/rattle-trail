// Copyright 2026 James Trefry
// SPDX-License-Identifier: MIT

import { api } from "./api.ts";
import type { Account } from "./api.ts";
import { $ } from "./dom.ts";
import { soon } from "./patience.ts";

type Assertion = PublicKeyCredential & { response: AuthenticatorAssertionResponse };
type Created = PublicKeyCredential & { response: AuthenticatorAttestationResponse };

interface AccountEvents {
  changed(account: Account): void;
  switched(): void;
  left(): void;
  /** Whether this browser has snakes that only a guest account keeps. */
  snakes(): Promise<boolean>;
}

// The player's account: a username and passkeys. The server starts every
// browser with a guest account, and a passkey lets other devices open it.
const bytes=(text: string)=>Uint8Array.from(atob(text.replaceAll("-","+").replaceAll("_","/")),letter=>letter.charCodeAt(0));
const text=(buffer: ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(buffer))).replaceAll("+","-").replaceAll("/","_").replaceAll("=","");
const known=(ids: string[])=>ids.map(id=>({type:"public-key" as const,id:bytes(id)}));

export const passkeysWork=()=>Boolean(window.PublicKeyCredential && navigator.credentials?.create);

/** Someone closed the device's own dialog, which needs no error. */
class Cancelled extends Error {}

async function ask<T>(act: () => Promise<T>): Promise<T> {
  try {
    return await act();
  } catch (thrown) {
    const error=thrown as Error;
    if (error.name==="NotAllowedError" || error.name==="AbortError") throw new Cancelled("Nothing was changed.");
    if (error.name==="InvalidStateError") throw new Error("This device already has a passkey for your account.");
    throw new Error("This device could not use a passkey.");
  }
}

/** Whether this browser can look for a passkey without offering a QR code. */
const looksHereOnly=async()=>{
  const can=await window.PublicKeyCredential?.getClientCapabilities?.().catch(()=>null);
  return Boolean(can?.immediateGet);
};

/**
 * Use a passkey the player has. `kind` is "sign-in" or "confirm". `hereOnly`
 * fails at once when this device has none, where the browser allows that.
 */
async function use(kind: "sign-in" | "confirm",hereOnly=false) {
  const asked=await api("POST /passkeys/challenge",{for:kind},soon());
  const {id,response}=await ask<Assertion>(()=>navigator.credentials.get({publicKey:{
    challenge:bytes(asked.challenge),rpId:asked.site,userVerification:"required",allowCredentials:known(asked.passkeys || []),
  },...(hereOnly && {uiMode:"immediate"})}) as Promise<Assertion>);
  return api(`POST /passkeys/${kind}`,{id,clientData:text(response.clientDataJSON),
    authenticatorData:text(response.authenticatorData),signature:text(response.signature)},soon());
}

async function create(pass: string | undefined) {
  const asked=await api("POST /passkeys/challenge",{for:"create"},soon());
  const {response}=await ask<Created>(()=>navigator.credentials.create({publicKey:{
    challenge:bytes(asked.challenge),
    rp:{id:asked.site,name:"Rattle Trail"},
    user:{id:Uint8Array.from(asked.account!.match(/../g)!,pair=>parseInt(pair,16)),name:asked.username!,displayName:asked.username!},
    pubKeyCredParams:[{type:"public-key",alg:-7}],
    authenticatorSelection:{residentKey:"required",requireResidentKey:true,userVerification:"required"},
    excludeCredentials:known(asked.passkeys!),
    attestation:"none",
  }}) as Promise<Created>);
  return api("POST /passkeys",{clientData:text(response.clientDataJSON),authenticatorData:text(response.getAuthenticatorData()),pass},soon());
}

/**
 * Run the account panel. `changed(account)` hears each new state,
 * `switched()` that another account is open, and `left()` that none is.
 */
export function setupAccount({changed,switched,left,snakes}: AccountEvents) {
  let account: Account, pass: string | undefined;
  const say=(message: string,bad?: boolean)=>{
    $("account-message").textContent=message;
    $("account-message").className=bad ? "bad" : "";
  };
  function show(next: Account) {
    account=next;
    pass=next.pass || pass;
    const saved=account.passkeys.length>0;
    $("username").value=account.username;
    $("account-state").textContent=!passkeysWork() ? "This browser cannot use passkeys, so your snakes stay in this browser only."
      : !saved ? "Your snakes live in this browser only. Save a passkey to keep them and to play on your other devices. It uses your face, fingerprint or device PIN. There is no password or email."
      : account.passkeys.length===1 && !account.passkeys[0]!.backedUp
        ? "Your only passkey is on one device. If you lose that device you lose your snakes, and nobody can restore them. Add a passkey on your phone or another device too."
        : "Your snakes are saved. Sign in with a passkey on any device to play them.";
    $("add-passkey").hidden=!passkeysWork();
    $("add-passkey").textContent=saved ? "Add another passkey" : "Save my snakes";
    $("passkeys").replaceChildren(...account.passkeys.map((passkey,index)=>{
      const row=document.createElement("li"), name=document.createElement("span"), remove=document.createElement("button");
      name.textContent="Passkey "+(index+1)+(passkey.backedUp ? " · Backed up" : " · On one device only");
      remove.className="plain";
      remove.textContent="Remove";
      remove.hidden=account.passkeys.length===1;
      remove.setAttribute("aria-label","Remove passkey "+(index+1));
      remove.onclick=()=>run(async()=>{
        if (!confirm("Remove passkey "+(index+1)+"? Every other device will be signed out.")) return;
        await confirmed();
        const spent=pass;
        pass="";
        show(await api("POST /passkeys/remove",{id:passkey.id,pass:spent},soon()));
        say("Passkey removed. Other devices are signed out.");
      });
      row.append(name,remove);
      return row;
    }));
    $("sign-outs").hidden=!saved;
    changed(account);
  }
  /** A pass lasts five minutes and works once. Ask only when there is none. */
  async function confirmed() {
    if (!pass) show(await use("confirm"));
  }
  async function run(act: () => Promise<unknown>) {
    say("");
    for (const button of $("account").querySelectorAll("button")) button.disabled=true;
    try {
      await act();
    } catch (error) {
      // An old pass may be why, so ask for a new one next time.
      pass="";
      say((error as Error).message,!(error instanceof Cancelled));
    } finally {
      for (const button of $("account").querySelectorAll("button")) button.disabled=false;
    }
  }
  const save=()=>run(async()=>{
    if (account.passkeys.length) await confirmed();
    const spent=pass;
    pass="";
    show(await create(spent));
    const safe=account.passkeys.length>1 || account.passkeys[0]!.backedUp;
    say(safe ? "Saved. Your snakes are safe." : "Saved.");
  });
  $("add-passkey").onclick=save;
  $("account-button").onclick=()=>{ say(""); $("account").showModal(); };
  $("rename").onsubmit=event=>{
    event.preventDefault();
    run(async()=>{
      show(await api("PUT /me/username",{username:$("username").value.trim()},soon()));
      say("You are now "+account.username+".");
    });
  };
  for (const [id,everywhere] of [["sign-out",false],["sign-out-everywhere",true]] as const) $(id).onclick=()=>run(async()=>{
    await api("POST /sign-out",{everywhere},soon());
    pass="";
    $("account").close();
    left();
  });
  return {
    async load() { show(await api("GET /me",undefined,soon())); return account; },
    /** Make the first passkey, which a player needs to enter the trail. */
    async first() {
      if (!passkeysWork()) throw new Error("This browser cannot make a passkey, and the trail needs one. Open this page in Chrome, Safari or Edge.");
      try {
        show(await create(undefined));
      } catch (error) {
        if (error instanceof Cancelled) throw new Error("No passkey was made. You need one to enter the trail.");
        throw error;
      }
    },
    /**
     * Resolves to "in", "cancelled", or "none here" when this device offered
     * no passkey. `anywhere` lets the browser use a phone, by QR code.
     */
    async signIn(anywhere: boolean) {
      const hereOnly=!anywhere && await looksHereOnly();
      // A guest's snakes stay with the guest account, which nothing else opens.
      if (await snakes() && !confirm("This browser has snakes on a guest account that is not saved. If you sign in to another account, you lose them. To keep them, cancel, press Play, and create a passkey.\n\nSign in anyway?")) return "cancelled";
      try {
        pass="";
        show(await use("sign-in",hereOnly));
      } catch (error) {
        if (error instanceof Cancelled) return hereOnly ? "none here" : "cancelled";
        throw error;
      }
      switched();
      return "in";
    },
  };
}
