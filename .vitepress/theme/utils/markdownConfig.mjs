import { tabsMarkdownPlugin } from "vitepress-plugin-tabs";
import markdownItAttrs from "markdown-it-attrs";
import container from "markdown-it-container";

// markdown-it
const markdownConfig = (md, themeConfig) => {
  // 插件
  md.use(markdownItAttrs);
  md.use(tabsMarkdownPlugin);
  // timeline
  md.use(container, "timeline", {
    validate: (params) => params.trim().match(/^timeline\s+(.*)$/),
    render: (tokens, idx) => {
      const m = tokens[idx].info.trim().match(/^timeline\s+(.*)$/);
      if (tokens[idx].nesting === 1) {
        return `<div class="timeline">
                    <span class="timeline-title">${md.utils.escapeHtml(m[1])}</span>
                    <div class="timeline-content">`;
      } else {
        return "</div></div>\n";
      }
    },
  });
  // radio
  md.use(container, "radio", {
    render: (tokens, idx, _options, env) => {
      const token = tokens[idx];
      const check = token.info.trim().slice("radio".length).trim();
      if (token.nesting === 1) {
        const isChecked = md.renderInline(check, {
          references: env.references,
        });
        return `<div class="radio">
          <div class="radio-point ${isChecked}" />`;
      } else {
        return "</div>";
      }
    },
  });
  // button
  md.use(container, "button", {
    render: (tokens, idx, _options) => {
      const token = tokens[idx];
      const check = token.info.trim().slice("button".length).trim();
      if (token.nesting === 1) {
        return `<button class="button ${check}">`;
      } else {
        return "</button>";
      }
    },
  });
  // card
  md.use(container, "card", {
    render: (tokens, idx, _options) => {
      const token = tokens[idx];
      if (token.nesting === 1) {
        return `<div class="card">`;
      } else {
        return "</div>";
      }
    },
  });
  // LaTeX tcolorbox 风格卡片（可折叠：math-toolbox / math-deriv；静态：tex-amber / tex-theorem）
  const registerTexBox = (name, variant, collapsible) => {
    md.use(container, name, {
      validate: (params) => params.trim().startsWith(name),
      render: (tokens, idx, _options, env) => {
        const token = tokens[idx];
        if (token.nesting === 1) {
          const rawTitle = token.info.trim().slice(name.length).trim();
          const titleHtml = md.renderInline(rawTitle || "", {
            references: env?.references || {},
          });
          if (collapsible) {
            return `<details class="tex-box tex-box--${variant}"><summary class="tex-box__header"><span class="tex-box__title">${titleHtml}</span><span class="tex-box__toggle" aria-hidden="true"></span></summary><div class="tex-box__body">\n`;
          }
          return `<div class="tex-box tex-box--${variant}"><div class="tex-box__header"><span class="tex-box__title">${titleHtml}</span></div><div class="tex-box__body">\n`;
        }
        return collapsible ? `</div></details>\n` : `</div></div>\n`;
      },
    });
  };
  registerTexBox("math-toolbox", "teal", true);
  registerTexBox("math-deriv", "navy", true);
  registerTexBox("tex-amber", "amber", false);
  registerTexBox("tex-theorem", "theorem", false);
  // 表格
  md.renderer.rules.table_open = () => {
    return '<div class="table-container"><table>';
  };
  md.renderer.rules.table_close = () => {
    return "</table></div>";
  };
  // 图片
  md.renderer.rules.image = (tokens, idx) => {
    const token = tokens[idx];
    const src = token.attrs[token.attrIndex("src")][1];
    const alt = token.content;
    if (!themeConfig.fancybox.enable) {
      return `<img src="${src}" alt="${alt}" loading="lazy">`;
    }
    return `<a class="img-fancybox" href="${src}" data-fancybox="gallery" data-caption="${alt}">
                <img class="post-img" src="${src}" alt="${alt}" loading="lazy" />
                <span class="post-img-tip">${alt}</span>
              </a>`;
  };
  
  // obsidian admonition
  const fence = md.renderer.rules.fence;
  md.renderer.rules.fence = (...args) => {
    const [tokens, idx] = args;
    const token = tokens[idx];
    const lang = token.info.trim();

    // 处理 Obsidian admonition
    if (lang.startsWith('ad-')) {
      const type = lang.substring(3); // 取ad-之后的内容，获取类型
      const content = token.content;

      const admonitionTypes = {
        'note': 'info',
        'question': 'info',
        'warning': 'warning',
        'tip': 'tip',
        'summary': 'info',
        'hint': 'tip',
        'important': 'warning',
        'caution': 'warning',
        'error': 'danger',
        'danger': 'danger'
      };

      const className = admonitionTypes[type] || 'info';
      const title = type.toUpperCase();

      return `<div class="${className} custom-block">
            <p class="custom-block-title">${title}</p>
            <div class="custom-block-content">
              ${md.render(content)}
            </div>
    </div>`;
    }
    return fence(...args);
  };

  // 为 MathJax 渲染出的公式附加 data-tex 源码，供「点击公式复制 LaTeX」工具使用
  const wrapMathRule = (ruleName) => {
    const orig = md.renderer.rules[ruleName];
    if (!orig) return;
    md.renderer.rules[ruleName] = (tokens, idx, options, env, self) => {
      const rendered = orig(tokens, idx, options, env, self);
      const tex = (tokens[idx]?.content || "").trim();
      if (!tex) return rendered;
      const escaped = md.utils.escapeHtml(tex);
      if (rendered.includes("<mjx-container")) {
        return rendered.replace("<mjx-container", `<mjx-container data-tex="${escaped}"`);
      }
      return `<span data-tex="${escaped}">${rendered}</span>`;
    };
  };
  wrapMathRule("math_inline");
  wrapMathRule("math_block");
};

export default markdownConfig;
