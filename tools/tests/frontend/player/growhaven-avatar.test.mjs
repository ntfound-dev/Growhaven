import test from "node:test";
import assert from "node:assert/strict";
import {readAvatar,saveAvatar,avatarStyle} from "../../../../app/player/player-avatar.mjs";
test("appearance choice persists independently of gameplay or wallet",()=>{
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 assert.equal(readAvatar(s),"male");assert.equal(saveAvatar(s,"female"),true);assert.equal(readAvatar(s),"female");
 assert.notEqual(avatarStyle("male").shirt,avatarStyle("female").shirt);
 assert.equal(saveAvatar(s,"admin"),false);assert.equal(readAvatar(s),"female");
 assert.equal(readAvatar({getItem(){throw Error("disabled")}}),"male");
 assert.equal(avatarStyle("unknown").id,"male");
});
