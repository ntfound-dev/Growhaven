import test from "node:test";
import assert from "node:assert/strict";
import {readAvatar,saveAvatar,avatarStyle,createSceneAvatarIdentity} from "../../../../app/player/player-avatar.mjs";
test("appearance choice persists independently of gameplay or wallet",()=>{
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 assert.equal(readAvatar(s),"male");assert.equal(saveAvatar(s,"female"),true);assert.equal(readAvatar(s),"female");
 assert.notEqual(avatarStyle("male").shirt,avatarStyle("female").shirt);
 assert.equal(saveAvatar(s,"admin"),false);assert.equal(readAvatar(s),"female");
 assert.equal(readAvatar({getItem(){throw Error("disabled")}}),"male");
 assert.equal(avatarStyle("unknown").id,"male");
});

test("immutable avatar identity survives incomplete reads, rejects foreign owners, and resets for a different scope",()=>{
 const pick=createSceneAvatarIdentity(),scope={chainId:"onyx-1",realm:"world",account:"a"},female={owner:"a",gender:"female"};
 assert.equal(pick(scope,null),null);assert.equal(pick(scope,female),"female");
 assert.equal(pick(scope,null),"female");assert.equal(pick(scope,{owner:"b",gender:"male"}),"female");
 assert.equal(pick(scope,{owner:"a",gender:"male"}),"female");
 assert.equal(pick({...scope,account:"b"},female),null);assert.equal(pick({...scope,account:"b"},{owner:"b",gender:"male"}),"male");
 assert.equal(pick({...scope,realm:"other"},null),null);assert.equal(pick(null,female),null);
});
