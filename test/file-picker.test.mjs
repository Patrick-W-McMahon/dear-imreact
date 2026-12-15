import {test} from "node:test";
import assert from "node:assert/strict";
import React from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {FilePicker, filePickerMatches, filePickerNameError} from "../dist/FilePicker.js";

test("matches case-insensitive suffixes including compound extensions", () => {
  const filter = {id:"archive", label:"Archive", extensions:[".tar.gz"]};
  assert.equal(filePickerMatches("Backup.TAR.GZ",filter), true);
  assert.equal(filePickerMatches("file.gz",filter), false);
  assert.equal(filePickerMatches("file.gz"), true);
});
test("rejects paths and empty names before asking the host", () => {
  for (const invalid of ["", " ", ".", "..", "folder/file", "folder\\file", "a\0b"]) {
    assert.ok(filePickerNameError(invalid, () => assert.fail("host should not receive invalid path")));
  }
  assert.equal(filePickerNameError("report.csv"), undefined);
  assert.equal(filePickerNameError("report.txt", () => "Use CSV"), "Use CSV");
});
test("renders host-owned navigation, disabled open and recoverable errors", () => {
  const props = {open:true,mode:"open",folder:{id:"child",name:"Archive"},
    ancestors:[{id:"root",name:"Projects"}],entries:[{id:"file",name:"Report.csv",kind:"file"}],
    onNavigate(){},onChoose(){},onCancel(){}};
  const html = renderToStaticMarkup(React.createElement(FilePicker, props));
  assert.match(html,/aria-label="Folder path"/);
  assert.match(html,/Report.csv/);
  assert.match(html,/type="submit"[^>]*disabled/);
  const retry = renderToStaticMarkup(React.createElement(FilePicker, {...props,error:"Unavailable",onRetry(){}}));
  assert.match(retry,/role="alert">Unavailable/);
  assert.match(retry,/>Retry</);
  assert.doesNotMatch(retry,/Report.csv/);
});
