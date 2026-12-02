import { it } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse, compileScript } from "@vue/compiler-sfc";
import { createSSRApp, h } from "vue";
import { renderToString } from "@vue/server-renderer";
import { PATENT_EXAMPLES } from "../../components/Tools/PatentToZmx/examples.mjs";
import { parseLensText } from "../lens/parse.mjs";

// Render the real SFC and calculation pipeline without a browser. Only the
// surrounding site's locale/base hooks are stubbed; optics and Vue are real.
const filename = new URL("../../components/Tools/PatentToZmx/CheckPanel.vue", import.meta.url);
const { descriptor } = parse(await readFile(filename, "utf8"));
let code = compileScript(descriptor, { id: "check-panel-test", inlineTemplate: true }).content;
code = code.replace(/import \{ useI18n \} from "@\/i18n";/,
  'const useI18n = () => ({ isEn: ref(false) });');
code = code.replace(/import \{ withBase \} from "vitepress";/, 'const withBase = value => value;');
code = code.replace(/from ["'](@\/[^"']+|vue)["']/g, (_, name) => {
  const url = name === "vue" ? import.meta.resolve("vue") : new URL(`../../${name.slice(2)}`, import.meta.url).href;
  return `from ${JSON.stringify(url)}`;
});
const { default: CheckPanel } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);

for (const example of PATENT_EXAMPLES) {
  it(`CheckPanel renders ${example.id} with populated geometry and aperture controls`, async () => {
    const system = parseLensText(example.text).system;
    const html = await renderToString(createSSRApp({ render: () => h(CheckPanel, { system }) }));
    assert.ok(html.includes("<svg"));
    assert.ok(html.includes("Optiland"));
    assert.ok(html.includes("CA (mm)"));
    assert.ok(html.includes('value="real"'));
    assert.ok(html.includes("semi-diameter"));
    assert.ok(!/NaN|undefined|\[object Object\]/.test(html));
    if (example.id === "doublet") {
      assert.equal((html.match(/class="lens-fill"/g) || []).length, 1);
      assert.ok(html.includes("min ET"));
    }
  });
}
