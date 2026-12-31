import test from "node:test";
import assert from "node:assert/strict";
import {tools,categories} from "../tools/catalog.js";

test("catalog contains exactly the 15 intended tools with unique ids and paths",()=>{
 assert.equal(tools.length,15);
 assert.equal(new Set(tools.map(t=>t.id)).size,15);
 assert.equal(new Set(tools.map(t=>t.path)).size,15);
 for(const tool of tools){
  assert.ok(tool.id&&tool.name&&tool.description&&tool.path.startsWith("/"));
  assert.ok(categories.some(category=>category.id===tool.category),tool.id+" has a valid category");
 }
});
test("all catalog tools have a non-empty description and supported category",()=>{
 assert.ok(tools.every(t=>t.description.trim().length>10));
 assert.deepEqual(new Set(tools.map(t=>t.category)),new Set(categories.map(c=>c.id)));
});
test("privacy policy route is reserved and not duplicated by a tool route",()=>{
 assert.equal(tools.some(t=>t.path==="/privacy-policy"),false);
});
