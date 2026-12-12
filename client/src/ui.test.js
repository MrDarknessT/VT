import { expect,test } from "vitest";
import { escape } from "./ui.js";
test("пользовательский HTML становится текстом",()=>expect(escape('<img src=x onerror=alert(1)>')).toBe("&lt;img src=x onerror=alert(1)&gt;"));
